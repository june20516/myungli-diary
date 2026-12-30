// 첫머리의 바탕: 무지갯빛 막이 천천히 흐릅니다. 셰이더 하나로 화면을 덮습니다(AQ9-R6).
const VERTEX = `#version 300 es
in vec2 place;
void main() { gl_Position = vec4(place, 0.0, 1.0); }`;

// 색은 design의 여섯 색 가운데 밝은 다섯을 흰빛에 섞은 것입니다. 명세가 오면 그 값으로 바꿉니다(#1989).
const FRAGMENT = `#version 300 es
precision mediump float;
uniform vec2 size;
uniform float seconds;
uniform float slide;
out vec4 color;

const vec3 PINK = vec3(1.0, 0.70, 0.75);
const vec3 SUN = vec3(1.0, 0.92, 0.55);
const vec3 MINT = vec3(0.60, 0.95, 0.86);
const vec3 BLUE = vec3(0.66, 0.72, 1.0);
const vec3 VIOLET = vec3(0.80, 0.68, 1.0);

vec3 rainbow(float turn) {
  float at = fract(turn) * 5.0;
  vec3 mixed = mix(PINK, SUN, smoothstep(0.0, 1.0, at));
  mixed = mix(mixed, MINT, smoothstep(1.0, 2.0, at));
  mixed = mix(mixed, BLUE, smoothstep(2.0, 3.0, at));
  mixed = mix(mixed, VIOLET, smoothstep(3.0, 4.0, at));
  return mix(mixed, PINK, smoothstep(4.0, 5.0, at));
}

void main() {
  vec2 at = gl_FragCoord.xy / size.x;
  at.x += slide;
  float wave = sin(at.x * 2.6 + seconds * 0.21) + sin(at.y * 3.1 - seconds * 0.17 + sin(at.x * 1.9) * 1.4);
  vec3 film = rainbow(at.x * 0.22 + at.y * 0.30 + wave * 0.13);
  float shine = pow(0.5 + 0.5 * sin((at.x + at.y) * 5.0 + wave * 1.6), 6.0);
  color = vec4(mix(film, vec3(1.0), 0.15 + shine * 0.45), 1.0);
}`;

/** 저사양 기기에서도 가볍게, 화면의 절반 크기로 그려 늘립니다. 막은 부드러워 차이가 보이지 않습니다. */
const DRAW_SCALE = 0.5;
/** 장면 하나를 넘길 때 막이 흐르는 거리(화면 폭의 몇 배) */
const SLIDE_PER_SCENE = 0.6;
/** 1초 뒤에 남는 거리의 비율. 작을수록 빨리 따라갑니다. */
const LEFT_AFTER_SECOND = 0.02;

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
  const slide = gl.getUniformLocation(program, "slide");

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
    gl.uniform1f(slide, current);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  };
  const stop = () => { cancelAnimationFrame(frame); canvas.removeEventListener("webglcontextlost", lose); };
  const lose = () => { stop(); onLost(); };
  canvas.addEventListener("webglcontextlost", lose);
  frame = requestAnimationFrame(draw);
  return { slideTo: (scene) => { target = scene * SLIDE_PER_SCENE; }, stop };
}
