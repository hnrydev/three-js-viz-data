/** Seeded PRNG for reproducible scatter plots */
export function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randn(rng) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** OLS: y = a + b*x */
export function ols1d(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const b = den === 0 ? 0 : num / den;
  const a = my - b * mx;
  return { a, b };
}

/** OLS plane y = b0 + b1*x1 + b2*x2 via normal equations */
export function ols2d(x1s, x2s, ys) {
  const n = x1s.length;
  let s1 = 0;
  let s2 = 0;
  let sy = 0;
  let s11 = 0;
  let s22 = 0;
  let s12 = 0;
  let s1y = 0;
  let s2y = 0;
  for (let i = 0; i < n; i++) {
    const x1 = x1s[i];
    const x2 = x2s[i];
    const y = ys[i];
    s1 += x1;
    s2 += x2;
    sy += y;
    s11 += x1 * x1;
    s22 += x2 * x2;
    s12 += x1 * x2;
    s1y += x1 * y;
    s2y += x2 * y;
  }
  const det =
    s11 * (s22 * n - s2 * s2) -
    s12 * (s12 * n - s2 * s1) +
    s1 * (s12 * s2 - s22 * s1);
  if (Math.abs(det) < 1e-9) return { b0: 0, b1: 0, b2: 0 };

  const b1 =
    (s1y * (s22 * n - s2 * s2) -
      s12 * (s2y * n - sy * s2) +
      sy * (s12 * s2 - s22 * s1)) /
    det;
  const b2 =
    (s11 * (s2y * n - sy * s2) -
      s1y * (s12 * n - s2 * s1) +
      sy * (s12 * s1 - s11 * s2)) /
    det;
  const b0 = (sy - b1 * s1 - b2 * s2) / n;
  return { b0, b1, b2 };
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
