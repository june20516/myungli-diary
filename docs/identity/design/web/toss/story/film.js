// 첫머리의 바탕: 무지갯빛 막. 멈춘 그림은 img/film.webp(story.css의 .film)다. 바탕을 바꿀 때는 이 둘만 바꾼다. 장면과 글은 여기를 모른다.
/** 화면보다 성기게 그려 키운다. 무늬가 부드러워 차이가 보이지 않는다 */
const DENSITY = 0.5;
const FRAME_MS = 33;
const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}";
const FRAGMENT = `precision highp float;uniform vec2 size;uniform float time,scene,calm;
vec3 rainbow(float t){return .5+.5*cos(6.2831*(t+vec3(.0,.33,.62)));}
void main(){
  vec2 p=gl_FragCoord.xy/size.x*1.5+vec2(scene*.9,0);float t=time*.09;
  for(int i=1;i<5;i++){float k=float(i);p+=vec2(sin(p.y*1.7*k*.6+t*k+scene),cos(p.x*1.5*k*.6-t*1.3))*.42/k;}
  vec3 color=mix(rainbow(p.x*.55+p.y*.5+scene*.17),vec3(1),.44);
  color+=pow(.5+.5*sin((p.x-p.y)*9.),14.)*.22;
  color=mix(color,vec3(1),calm); // 장면마다 다른 세기. 0이 가장 진하다
  float words=smoothstep(.62,.30,gl_FragCoord.y/size.y); // 글이 놓이는 아래쪽과 버튼이 있는 맨 위를 밝힌다
  words=max(words,smoothstep(.86,.94,gl_FragCoord.y/size.y));
  gl_FragColor=vec4(mix(color,vec3(1),words*.42),1);
}`;

/** 막을 그리기 시작한다. show(장면 번호, 옅기 0~1)로 옆으로 흘리고, stop()으로 멈춘다. WebGL이 없으면 null */
export function startFilm(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const [size, time, scene, calm] = ["size", "time", "scene", "calm"].map((name) => gl.getUniformLocation(program, name));
  let target = 0, at = 0, targetCalm = 0, atCalm = 0, last = 0, frame = 0;
  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    if (now - last < FRAME_MS) return;
    const step = Math.min(1, ((now - last) / 1000) * 2.4);
    at += (target - at) * step;
    atCalm += (targetCalm - atCalm) * step;
    last = now;
    const width = Math.round(canvas.clientWidth * DENSITY), height = Math.round(canvas.clientHeight * DENSITY);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(size, width, height); gl.uniform1f(time, now / 1000); gl.uniform1f(scene, at); gl.uniform1f(calm, atCalm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  frame = requestAnimationFrame(draw);
  return { show(next, nextCalm = 0) { target = next; targetCalm = nextCalm; }, stop() { cancelAnimationFrame(frame); } };
}
