// 첫머리의 바탕: 무지갯빛 막이 천천히 흐릅니다. 셰이더 하나로 화면을 덮습니다(AQ9-R6).
const VERTEX = `#version 300 es
in vec2 place;
void main() { gl_Position = vec4(place, 0.0, 1.0); }`;

// 사용자께 보여 드린 시안의 막입니다(AQ9-R6). 아래쪽은 글이 놓여 더 밝습니다.
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float seconds;
uniform float scene;
out vec4 color;

vec3 film(float thickness) { return 0.5 + 0.5 * cos(6.2831 * (thickness + vec3(0.0, 0.33, 0.62))); }

void main() {
  vec2 at = gl_FragCoord.xy / size.x * 1.5 + vec2(scene * 0.9, 0.0);
  float time = seconds * 0.09;
  for (int i = 1; i < 5; i++) {
    float k = float(i);
    at += vec2(sin(at.y * 1.02 * k + time * k + scene), cos(at.x * 0.9 * k - time * 1.3)) * 0.42 / k;
  }
  vec3 mixed = mix(film(at.x * 0.55 + at.y * 0.5 + scene * 0.17), vec3(1.0), 0.44);
  mixed += pow(0.5 + 0.5 * sin((at.x - at.y) * 9.0), 14.0) * 0.22;
  float low = smoothstep(0.62, 0.30, gl_FragCoord.y / size.y);
  color = vec4(mix(mixed, vec3(1.0), low * 0.42), 1.0);
}`;

/** 저사양 기기에서도 가볍게, 화면의 절반 크기로 그려 늘립니다. 막은 부드러워 차이가 보이지 않습니다. */
const DRAW_SCALE = 0.5;
/** 1초 뒤에 남는 거리의 비율. 작을수록 새 장면을 빨리 따라갑니다. */
const LEFT_AFTER_SECOND = 0.09;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (vertex === null || fragment === null) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) === true ? program : null;
}

/** 화면을 다 덮는 세모 하나 */
function coverScreen(gl: WebGL2RenderingContext, program: WebGLProgram): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, "place");
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
}

export interface Film {
  readonly slideTo: (scene: number) => void;
  readonly stop: () => void;
}

/** 막을 흐르게 합니다. 그릴 수 없는 기기이면 null이고, 도중에 끊기면 onLost를 부릅니다. */
export function startFilm(canvas: HTMLCanvasElement, onLost: () => void): Film | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  const program = gl === null ? null : createProgram(gl);
  if (gl === null || program === null) return null;
  gl.useProgram(program);
  coverScreen(gl, program);
  const size = gl.getUniformLocation(program, "size");
  const seconds = gl.getUniformLocation(program, "seconds");
  const scene = gl.getUniformLocation(program, "scene");

  let target = 0;
  let current = 0;
  let before: number | null = null;
  let frame = 0;
  const draw = (now: number) => {
    const passed = before === null ? 0 : (now - before) / 1000;
    before = now;
    current = target + (current - target) * LEFT_AFTER_SECOND ** passed;
    const width = Math.round(canvas.clientWidth * DRAW_SCALE);
    const height = Math.round(canvas.clientHeight * DRAW_SCALE);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(size, width, height);
    gl.uniform1f(seconds, now / 1000);
    gl.uniform1f(scene, current);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  };
  const stop = () => { cancelAnimationFrame(frame); canvas.removeEventListener("webglcontextlost", lose); };
  const lose = () => { stop(); onLost(); };
  canvas.addEventListener("webglcontextlost", lose);
  frame = requestAnimationFrame(draw);
  return { slideTo: (at) => { target = at; }, stop };
}
