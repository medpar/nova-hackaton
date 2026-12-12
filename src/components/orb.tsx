"use client";

// The interviewer's orb: a soft, round body of drifting light drawn by a small WebGL
// fragment shader. It follows the conversation state and live audio levels.
import { useEffect, useRef } from "react";

export type OrbState = "idle" | "connecting" | "listening" | "thinking" | "speaking";

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uIn;
uniform float uOut;
uniform float uEnergy;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;

// A round, translucent body of light with a crisp edge: three slow fields of colour fold
// into each other inside it. The voice brightens its middle and fills it in.
float glow(vec2 p, vec2 c, float s){ vec2 d = p - c; return exp(-dot(d, d) / (s * s)); }
mat2 rot(float a){ float c = cos(a); float s = sin(a); return mat2(c, -s, s, c); }
float swirl(vec2 q, float t){
  q += 0.38 * vec2(sin(q.y * 1.7 + t * 1.1), cos(q.x * 1.5 - t * 0.9));
  q += 0.20 * vec2(sin(q.y * 3.1 - t * 0.7 + 1.7), cos(q.x * 2.7 + t * 0.8 + 0.6));
  return 0.5 + 0.5 * sin(q.x * 2.3 + q.y * 1.4 + t * 0.6);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y) * 2.0;
  float R = 0.78 + 0.04 * uOut + 0.012 * uIn + 0.006 * sin(uTime * 0.9);
  vec2 s = uv / R;
  float r = length(s);
  float t = uTime * (0.50 + 0.95 * uEnergy);

  // Colour drifts in three broad layers that turn against each other. The blends are
  // wide on purpose: no shapes, only gradients moving through one another.
  vec2 p = s * (0.95 + 0.30 * r * r);
  float deep = swirl(rot(t * 0.07) * p * 0.90 + vec2(3.1, 1.7), t * 0.8);
  float flow = swirl(rot(-t * 0.10) * p * (1.30 - 0.20 * uOut) + vec2(-2.0, 0.6), t * 1.1);
  float veil = swirl(rot(t * 0.05 + 1.9) * p * 0.72 + vec2(0.7, -4.2), t * 0.55);

  vec3 col = mix(uB, uA, smoothstep(0.0, 1.0, deep));
  col = mix(col, uC, smoothstep(0.15, 1.0, flow * (1.0 - deep)) * 0.50);
  col = mix(col, vec3(0.97, 1.0, 0.99), veil * veil * (0.26 + 0.20 * flow));
  // Light from inside: a soft bright heart that drifts, and swells with the voice.
  float ember = glow(s, 0.16 * vec2(cos(t * 0.9), sin(t * 1.2)), 0.46 + 0.30 * uOut);
  col = mix(col, vec3(0.92, 1.0, 0.98), ember * (0.26 + 0.55 * uOut + 0.22 * uIn));
  // A deeper rim gives the body a readable edge without a glass highlight.
  col = mix(col, mix(uA, uC, 0.22), smoothstep(0.55, 0.98, r) * 0.58);

  // A crisp edge, antialiased over about two pixels whatever the size.
  float px = 2.0 / (min(uRes.x, uRes.y) * R);
  float edge = 1.0 - smoothstep(1.0 - 2.0 * px, 1.0, r);
  // Translucent: the middle lets the page through, the body gathers toward the rim, and the voice fills it in.
  float body = mix(0.50, 0.94, smoothstep(0.10, 1.0, r * r)) + 0.16 * uOut + 0.08 * uIn;
  float alpha = edge * clamp(body, 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}`;

const ENERGY: Record<OrbState, number> = { idle: 0.12, connecting: 0.75, listening: 0.3, thinking: 0.85, speaking: 0.5 };

function hex(c: string): [number, number, number] {
  const n = parseInt(c.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function Orb({
  state = "idle",
  levels,
  className = "",
  colors = ["#0eb0a4", "#c9f4ee", "#0b4a6e"],
}: {
  state?: OrbState;
  /** Read once per frame; return live input and output levels in 0..1. */
  levels?: () => { input: number; output: number };
  className?: string;
  colors?: [string, string, string];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const levelsRef = useRef(levels);
  stateRef.current = state;
  levelsRef.current = levels;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const [a, b, c] = colors.map(hex);
    gl.uniform3fv(u("uA"), a);
    gl.uniform3fv(u("uB"), b);
    gl.uniform3fv(u("uC"), c);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let energy = ENERGY[stateRef.current];
    let input = 0;
    let output = 0;
    let time = Math.random() * 40;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Layout size, not the on-screen box: a scaled parent (the pitch deck's stage) must not lower the resolution.
      canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = levelsRef.current?.() ?? { input: 0, output: 0 };
      energy += (ENERGY[stateRef.current] - energy) * Math.min(1, dt * 3);
      input += (Math.min(1, target.input) - input) * Math.min(1, dt * 10);
      output += (Math.min(1, target.output) - output) * Math.min(1, dt * 12);
      time += dt * (reduced ? 0.15 : 1);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uTime"), time);
      gl.uniform1f(u("uEnergy"), energy);
      gl.uniform1f(u("uIn"), input);
      gl.uniform1f(u("uOut"), output);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // Colours are fixed per mount; state and levels are read through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative aspect-square ${className}`}>
      <div className="animate-float absolute inset-0">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />
      </div>
    </div>
  );
}
