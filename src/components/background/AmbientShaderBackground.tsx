import { useEffect, useRef } from 'react';

interface AmbientShaderBackgroundProps {
  /** 2–3 Hex-Farben für das aktuelle Kapitel */
  colors: readonly [string, string] | readonly [string, string, string];
  /** Stark gedimmt auf Slide 1 (blüht ab Slide 2 weich auf) */
  dimmed?: boolean;
  /** Optionaler Referenz-Container zum Auslesen von --rx / --ry */
  gyroSourceRef?: React.RefObject<HTMLElement | null>;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [0.08, 0.08, 0.12];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  varying vec2 v_uv;

  uniform float u_time;
  uniform vec2 u_res;
  uniform vec2 u_tilt;
  uniform float u_dim;
  uniform vec3 u_c1;
  uniform vec3 u_c2;
  uniform vec3 u_c3;

  // Große, ultra-weiche, abstrakte Farbflächen (ruhige Bewegung, null unruhige Details)
  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Dezenter Gyroskop-/Maus-Parallax
    p += u_tilt * 0.14;

    float t = u_time * 0.48;

    // Drei große, sanft driftende Licht-Zentren
    vec2 c1Pos = vec2(sin(t * 0.72) * 0.34, cos(t * 0.58) * 0.28 + 0.12);
    vec2 c2Pos = vec2(cos(t * 0.61 + 1.8) * 0.38, sin(t * 0.67 + 0.7) * 0.32 - 0.14);
    vec2 c3Pos = vec2(sin(t * 0.52 + 3.4) * 0.32, cos(t * 0.49 + 2.2) * 0.34);

    float b1 = exp(-dot(p - c1Pos, p - c1Pos) * 2.1);
    float b2 = exp(-dot(p - c2Pos, p - c2Pos) * 1.85);
    float b3 = exp(-dot(p - c3Pos, p - c3Pos) * 2.3);

    vec3 base = vec3(0.032, 0.032, 0.044);
    vec3 col = base;
    col += u_c1 * b1 * 0.95;
    col += u_c2 * b2 * 0.85;
    col += u_c3 * b3 * 0.65;

    // Sanftes Tonemapping & Dimmung
    col = mix(base, col, u_dim);

    // Subtiles Film-Grain gegen Color-Banding auf OLED-Displays
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    col += (grain - 0.5) * 0.012;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Flüssiger, GPU-beschleunigter WebGL-Aurora-Hintergrund für alle Story-Slides.
 * Interpoliert Kapitel-Farben und Dimmung weich über Uniforms ohne React-Re-Renders.
 */
export function AmbientShaderBackground({
  colors,
  dimmed = false,
  gyroSourceRef,
}: AmbientShaderBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetColorsRef = useRef<[number, number, number][]>([
    hexToRgb(colors[0]),
    hexToRgb(colors[1]),
    hexToRgb(colors[2] ?? colors[1]),
  ]);
  const targetDimRef = useRef<number>(dimmed ? 0.52 : 0.95);

  useEffect(() => {
    targetColorsRef.current = [
      hexToRgb(colors[0]),
      hexToRgb(colors[1]),
      hexToRgb(colors[2] ?? colors[1]),
    ];
  }, [colors]);

  useEffect(() => {
    targetDimRef.current = dimmed ? 0.52 : 0.95;
  }, [dimmed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'u_time');
    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTilt = gl.getUniformLocation(program, 'u_tilt');
    const uDim = gl.getUniformLocation(program, 'u_dim');
    const uC1 = gl.getUniformLocation(program, 'u_c1');
    const uC2 = gl.getUniformLocation(program, 'u_c2');
    const uC3 = gl.getUniformLocation(program, 'u_c3');

    const curC1: [number, number, number] = [...targetColorsRef.current[0]!];
    const curC2: [number, number, number] = [...targetColorsRef.current[1]!];
    const curC3: [number, number, number] = [...targetColorsRef.current[2]!];
    let curDim = targetDimRef.current;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor((rect.width || window.innerWidth) * dpr));
      const h = Math.max(1, Math.floor((rect.height || window.innerHeight) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const lerpVec3 = (
      cur: [number, number, number],
      tgt: [number, number, number],
      f: number
    ) => {
      cur[0] += (tgt[0] - cur[0]) * f;
      cur[1] += (tgt[1] - cur[1]) * f;
      cur[2] += (tgt[2] - cur[2]) * f;
    };

    const render = (ts: number) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden) {
        lastTs = ts;
        return;
      }

      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;

      const lerpSpeed = Math.min(1, dt * 2.4);
      const [t1, t2, t3] = targetColorsRef.current;
      lerpVec3(curC1, t1!, lerpSpeed);
      lerpVec3(curC2, t2!, lerpSpeed);
      lerpVec3(curC3, t3!, lerpSpeed);
      curDim += (targetDimRef.current - curDim) * lerpSpeed;

      const el = gyroSourceRef?.current ?? document.documentElement;
      const rx = Number.parseFloat(el.style.getPropertyValue('--rx')) || 0;
      const ry = Number.parseFloat(el.style.getPropertyValue('--ry')) || 0;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uTilt, ry, -rx);
      gl.uniform1f(uDim, curDim);
      gl.uniform3fv(uC1, curC1);
      gl.uniform3fv(uC2, curC2);
      gl.uniform3fv(uC3, curC3);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('resize', resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, [gyroSourceRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 z-0 w-screen"
      style={{
        top: 'calc(-1 * env(safe-area-inset-top, 0px))',
        height:
          'calc(100lvh + env(safe-area-inset-top, 0px) + env(safe-area-inset-bottom, 0px))',
      }}
    />
  );
}
