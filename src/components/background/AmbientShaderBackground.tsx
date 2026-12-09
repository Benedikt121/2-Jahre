import { useEffect, useRef } from 'react';
import { audioManager } from '../../services/audioManager';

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
  uniform float u_beat;
  uniform vec3 u_c1;
  uniform vec3 u_c2;
  uniform vec3 u_c3;

  // 2D-Hash für organisches 35mm-Analog-Grain (~12 fps)
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Sanfte elliptische Apple-Music-Farbfelder (abgestimmt auf iPhone-Hochformat)
  float softField(vec2 p, vec2 center, vec2 radii, float angle) {
    vec2 d = p - center;
    float cs = cos(angle);
    float sn = sin(angle);
    vec2 rot = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs) / radii;
    return exp(-dot(rot, rot) * 2.2);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);
    // Auf kürzere Seite normieren, damit Formen im iPhone-Hochformat klar sichtbar & plastisch sind
    vec2 p = (uv - 0.5) * vec2(min(aspect, 1.0), min(1.0 / max(aspect, 0.001), 1.0)) * 2.0;

    // Zweischichtiger Gyroskop-Parallax (tiefe Farbwolke + gegenläufiger Lichtschimmer)
    vec2 pDeep = p + u_tilt * 0.16;
    vec2 pVeil = p - u_tilt * 0.22;

    float t = u_time * 0.55;
    float pulse = 1.0 + u_beat * 0.22;

    // 4 klar getrennte, samtige Farbwolken, die organisch über den Screen driften
    float f1 = softField(
      pDeep,
      vec2(sin(t * 0.72) * 0.42 - 0.10, cos(t * 0.58) * 0.52 + 0.22),
      vec2(0.62, 0.44) * pulse,
      t * 0.24
    );
    float f2 = softField(
      pDeep,
      vec2(cos(t * 0.64 + 1.8) * 0.45 + 0.12, sin(t * 0.68 + 0.9) * 0.55 - 0.25),
      vec2(0.58, 0.48) * pulse,
      -t * 0.20 + 0.8
    );
    float f3 = softField(
      pDeep,
      vec2(sin(t * 0.51 + 3.5) * 0.40, cos(t * 0.49 + 2.2) * 0.58),
      vec2(0.52, 0.56) * pulse,
      t * 0.16 + 1.5
    );
    float f4 = softField(
      pDeep,
      vec2(cos(t * 0.44 + 4.9) * 0.36 - 0.08, sin(t * 0.53 + 2.8) * 0.48 + 0.08),
      vec2(0.46, 0.40),
      -t * 0.14
    );

    // Satte OLED-Basis + leuchtende Farbwolken mit klaren hell/dunkel-Kontrasten
    vec3 base = vec3(0.032, 0.030, 0.052);
    vec3 cAccent = mix(u_c1, u_c2, 0.5) * 1.15 + vec3(0.06, 0.02, 0.10);

    vec3 glow = vec3(0.0);
    glow += u_c1 * f1 * 0.95;
    glow += u_c2 * f2 * 0.88;
    glow += u_c3 * f3 * 0.65;
    glow += cAccent * f4 * 0.55;

    // Gegenläufiger Vordergrund-Lichtschimmer (spürbare 3D-Tiefe beim Kippen)
    float veil = softField(
      pVeil,
      vec2(sin(t * 0.40 + 1.1) * 0.36, cos(t * 0.46 + 0.4) * 0.46),
      vec2(0.42, 0.30) * pulse,
      t * 0.28
    );
    vec3 veilColor = mix(u_c1, vec3(1.0, 0.78, 0.92), 0.35);
    glow += veilColor * veil * (0.34 + u_beat * 0.35);

    // Soft-Screen-Tonemapping mit dezentem, organischem Musik-Atmen
    vec3 luminous = 1.0 - exp(-glow * (1.15 + u_beat * 0.42));
    vec3 col = mix(base, base + luminous * (0.88 + u_beat * 0.12), u_dim);

    // Lebendiges 35mm-Analog-Film-Grain (~12 fps)
    float grainFrame = floor(u_time * 12.0);
    float grain = hash12(gl_FragCoord.xy + vec2(grainFrame * 17.3, grainFrame * 31.7));
    col += (grain - 0.5) * 0.028;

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
  const targetDimRef = useRef<number>(dimmed ? 0.68 : 1.0);

  useEffect(() => {
    targetColorsRef.current = [
      hexToRgb(colors[0]),
      hexToRgb(colors[1]),
      hexToRgb(colors[2] ?? colors[1]),
    ];
  }, [colors]);

  useEffect(() => {
    targetDimRef.current = dimmed ? 0.68 : 1.0;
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
    const uBeat = gl.getUniformLocation(program, 'u_beat');
    const uC1 = gl.getUniformLocation(program, 'u_c1');
    const uC2 = gl.getUniformLocation(program, 'u_c2');
    const uC3 = gl.getUniformLocation(program, 'u_c3');

    const curC1: [number, number, number] = [...targetColorsRef.current[0]!];
    const curC2: [number, number, number] = [...targetColorsRef.current[1]!];
    const curC3: [number, number, number] = [...targetColorsRef.current[2]!];
    let curDim = targetDimRef.current;
    let curBeat = 0;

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

      // Sanftes Musik-Atmen aus dem AudioManager-Analyser
      const rawBeat = audioManager.getBassLevel();
      curBeat += (rawBeat - curBeat) * Math.min(1, dt * 10.0);

      const el = gyroSourceRef?.current ?? document.documentElement;
      const rx = Number.parseFloat(el.style.getPropertyValue('--rx')) || 0;
      const ry = Number.parseFloat(el.style.getPropertyValue('--ry')) || 0;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uTilt, ry, -rx);
      gl.uniform1f(uDim, curDim);
      gl.uniform1f(uBeat, curBeat);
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
