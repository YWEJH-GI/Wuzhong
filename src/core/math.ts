const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;
const plus = (a: number[], b: number[], k = 1) => a.map((x, i) => x + k * b[i]),
  dot = (a: number[], b: number[]) => a.reduce((s, t, i) => s + b[i] * t, 0),
  norm = (a: number[]) => a.map((x) => x / hypot(...a)),
  clamp = (x: number, a: number, b: number) => max(a, min(b, x));

export { abs, clamp, min, sin, PI, cos, plus, atan2, hypot, max, dot, norm };
