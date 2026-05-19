import * as THREE from "three";
import { mulberry32, randn, ols1d, ols2d } from "./math.js";
import {
  makeAxes,
  makeGrid,
  makePoints,
  makeLine,
  makePlaneMesh,
  disposeObject,
} from "./three-utils.js";

const COLORS = {
  data: 0xe8ecf4,
  fit: 0x5eead4,
  true: 0x60a5fa,
  biased: 0xf87171,
  residual: 0xfbbf24,
  treated: 0x5eead4,
  control: 0x94a3b8,
  post: 0xfbbf24,
};

function residualLines(xs, ys, a, b, axis = "y") {
  const lines = [];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = ys[i];
    const yHat = a + b * x;
    if (axis === "y") {
      lines.push(new THREE.Vector3(x, y, 0), new THREE.Vector3(x, yHat, 0));
    } else {
      lines.push(new THREE.Vector3(x, 0, y), new THREE.Vector3(x, yHat, 0));
    }
  }
  return lines;
}

export const concepts = [
  {
    id: "ols",
    title: "Simple OLS",
    tagline: "Least squares as vertical distance minimization",
    explanation:
      "Each point is an observation (X, Y). OLS finds the line that minimizes the sum of squared vertical residuals ε̂ᵢ = Yᵢ − Ŷᵢ. Drag noise to see how dispersion affects the fitted slope β̂₁.",
    formulas: [
      { label: "Model", value: "Yᵢ = β₀ + β₁Xᵢ + εᵢ" },
      { label: "Estimator", value: "β̂₁ = Cov(X,Y) / Var(X)" },
      { label: "Objective", value: "min Σ ε̂ᵢ²" },
    ],
    controls: [
      { id: "noise", label: "Error SD (σ)", min: 0.1, max: 2.5, step: 0.05, value: 0.8 },
      { id: "slope", label: "True β₁", min: -1.5, max: 2, step: 0.05, value: 1.1 },
    ],
    build(params) {
      const group = new THREE.Group();
      const rng = mulberry32(42);
      const n = 80;
      const xs = [];
      const ys = [];
      const b0 = 0.5;

      for (let i = 0; i < n; i++) {
        const x = rng() * 8 - 4;
        const eps = randn(rng) * params.noise;
        const y = b0 + params.slope * x + eps;
        xs.push(x);
        ys.push(y);
      }

      const { a, b } = ols1d(xs, ys);
      const positions = [];
      xs.forEach((x, i) => positions.push(x, ys[i], 0));
      group.add(makePoints(positions, COLORS.data));

      const resPts = residualLines(xs, ys, a, b);
      group.add(makeLine(resPts, COLORS.residual, 0.35));

      const linePts = [
        new THREE.Vector3(-4.5, a + b * -4.5, 0),
        new THREE.Vector3(4.5, a + b * 4.5, 0),
      ];
      group.add(makeLine(linePts, COLORS.fit, 1));

      group.add(makeGrid(10, 20));
      group.add(makeAxes(5, ["X", "Y", ""]));

      return {
        group,
        stats: {
          "β̂₀": a.toFixed(3),
          "β̂₁": b.toFixed(3),
          "True β₁": params.slope.toFixed(3),
        },
        cameraHint: { pos: [0, 0, 10], target: [0, 0, 0] },
      };
    },
  },

  {
    id: "multivariate",
    title: "Multiple Regression",
    tagline: "Fitted hyperplane in (X₁, X₂, Y) space",
    explanation:
      "With two regressors, OLS fits a plane Ŷ = β̂₀ + β̂₁X₁ + β̂₂X₂. Residuals are vertical in Y. Rotate the view: partial slopes hold other variables fixed in the regression, even though we plot all three dimensions at once.",
    formulas: [
      { label: "Model", value: "Y = β₀ + β₁X₁ + β₂X₂ + ε" },
      { label: "Geometry", value: "Ŷ lies on a plane in ℝ³" },
      { label: "Normal equations", value: "X′X β̂ = X′Y" },
    ],
    controls: [
      { id: "b1", label: "True β₁", min: -1.5, max: 1.5, step: 0.05, value: 0.9 },
      { id: "b2", label: "True β₂", min: -1.5, max: 1.5, step: 0.05, value: -0.6 },
      { id: "noise", label: "Error SD", min: 0.1, max: 1.5, step: 0.05, value: 0.45 },
    ],
    build(params) {
      const group = new THREE.Group();
      const rng = mulberry32(7);
      const n = 120;
      const x1s = [];
      const x2s = [];
      const ys = [];
      const b0 = 1;

      for (let i = 0; i < n; i++) {
        const x1 = rng() * 6 - 3;
        const x2 = rng() * 6 - 3;
        const y = b0 + params.b1 * x1 + params.b2 * x2 + randn(rng) * params.noise;
        x1s.push(x1);
        x2s.push(x2);
        ys.push(y);
      }

      const fit = ols2d(x1s, x2s, ys);
      const positions = [];
      for (let i = 0; i < n; i++) {
        positions.push(x1s[i], ys[i], x2s[i]);
      }
      group.add(makePoints(positions, COLORS.data, 0.06));

      const resLines = [];
      for (let i = 0; i < n; i++) {
        const x1 = x1s[i];
        const x2 = x2s[i];
        const y = ys[i];
        const yHat = fit.b0 + fit.b1 * x1 + fit.b2 * x2;
        resLines.push(
          new THREE.Vector3(x1, y, x2),
          new THREE.Vector3(x1, yHat, x2)
        );
      }
      group.add(makeLine(resLines, COLORS.residual, 0.25));

      group.add(makePlaneMesh(fit.b0, fit.b1, fit.b2, 3.2));
      const edge = [];
      for (let x1 = -3; x1 <= 3; x1 += 6) {
        edge.push(
          new THREE.Vector3(-3, fit.b0 + fit.b1 * -3 + fit.b2 * x1, x1),
          new THREE.Vector3(3, fit.b0 + fit.b1 * 3 + fit.b2 * x1, x1)
        );
      }
      group.add(makeLine(edge, COLORS.fit, 0.9));

      group.add(makeAxes(4, ["X₁", "Y", "X₂"]));

      return {
        group,
        stats: {
          "β̂₁": fit.b1.toFixed(3),
          "β̂₂": fit.b2.toFixed(3),
          "True β₁": params.b1.toFixed(3),
          "True β₂": params.b2.toFixed(3),
        },
      };
    },
  },

  {
    id: "hetero",
    title: "Heteroskedasticity",
    tagline: "Non-constant Var(ε|X): the funnel",
    explanation:
      "Homoskedasticity assumes Var(ε|X) is constant. Here variance grows with X (a common misspecification). OLS remains unbiased for β₁ under exogeneity, but standard errors and confidence intervals that assume constant variance are wrong.",
    formulas: [
      { label: "Issue", value: "Var(εᵢ|Xᵢ) = σ² h(Xᵢ)" },
      { label: "Example", value: "σ(X) = σ₀ + λX" },
      { label: "Fix", value: "Robust (HC) SEs or WLS" },
    ],
    controls: [
      { id: "lambda", label: "Variance slope (λ)", min: 0, max: 0.8, step: 0.02, value: 0.35 },
      { id: "slope", label: "True β₁", min: 0.2, max: 1.5, step: 0.05, value: 0.85 },
    ],
    build(params) {
      const group = new THREE.Group();
      const rng = mulberry32(99);
      const n = 100;
      const xs = [];
      const ys = [];
      const b0 = 0;

      for (let i = 0; i < n; i++) {
        const x = rng() * 8 - 3;
        const sigma = 0.15 + params.lambda * Math.max(0, x + 3);
        const y = b0 + params.slope * x + randn(rng) * sigma;
        xs.push(x);
        ys.push(y);
      }

      const { a, b } = ols1d(xs, ys);
      const positions = [];
      xs.forEach((x, i) => positions.push(x, ys[i], 0));
      group.add(makePoints(positions, COLORS.data, 0.065));

      const funnel = [];
      for (let x = -3; x <= 5; x += 0.25) {
        const sigma = 0.15 + params.lambda * Math.max(0, x + 3);
        funnel.push(new THREE.Vector3(x, a + b * x + 2 * sigma, 0.02));
        funnel.push(new THREE.Vector3(x, a + b * x - 2 * sigma, 0.02));
      }
      group.add(makeLine(funnel, COLORS.warn, 0.4));

      const linePts = [
        new THREE.Vector3(-3.5, a + b * -3.5, 0),
        new THREE.Vector3(5, a + b * 5, 0),
      ];
      group.add(makeLine(linePts, COLORS.fit, 1));
      group.add(makeGrid(10, 20));
      group.add(makeAxes(5, ["X", "Y", ""]));

      return {
        group,
        stats: {
          "β̂₁": b.toFixed(3),
          "σ at X=−3": (0.15).toFixed(2),
          "σ at X=5": (0.15 + params.lambda * 8).toFixed(2),
        },
        cameraHint: { pos: [0, 1, 11], target: [1, 0, 0] },
      };
    },
  },

  {
    id: "ovb",
    title: "Omitted Variable Bias",
    tagline: "Short vs long regression in 3D",
    explanation:
      "True DGP: Y = α + βX + γZ + ε. Regressing Y on X only omits Z. If Cov(X,Z) ≠ 0, the short-regression slope is biased: plim β̂_short = β + γ·Cov(X,Z)/Var(X). Blue = long regression plane; red = short regression line projected into (X,Y).",
    formulas: [
      { label: "Long", value: "Y = α + βX + γZ + ε" },
      { label: "Short", value: "Y = α* + β*X + u" },
      { label: "Bias", value: "β* − β = γ·Cov(X,Z)/Var(X)" },
    ],
    controls: [
      { id: "gamma", label: "True γ on Z", min: -1.5, max: 1.5, step: 0.05, value: 1.0 },
      { id: "corr", label: "Corr(X,Z)", min: -0.9, max: 0.9, step: 0.05, value: 0.65 },
      { id: "beta", label: "True β on X", min: 0.2, max: 1.2, step: 0.05, value: 0.5 },
    ],
    build(params) {
      const group = new THREE.Group();
      const rng = mulberry32(13);
      const n = 100;
      const xs = [];
      const zs = [];
      const ys = [];
      const alpha = 0.5;

      for (let i = 0; i < n; i++) {
        const z = randn(rng);
        const x = params.corr * z + Math.sqrt(1 - params.corr ** 2) * randn(rng);
        const y =
          alpha + params.beta * x + params.gamma * z + randn(rng) * 0.35;
        xs.push(x * 2);
        zs.push(z * 2);
        ys.push(y);
      }

      const long = ols2d(xs, zs, ys);
      const short = ols1d(xs, ys);

      const positions = [];
      for (let i = 0; i < n; i++) positions.push(xs[i], ys[i], zs[i]);
      group.add(makePoints(positions, COLORS.data, 0.06));

      group.add(makePlaneMesh(long.b0, long.b1, long.b2, 2.8, COLORS.true));

      const shortLine = [
        new THREE.Vector3(-3, short.a + short.b * -3, 0),
        new THREE.Vector3(3, short.a + short.b * 3, 0),
      ];
      group.add(makeLine(shortLine, COLORS.biased, 1));

      group.add(makeAxes(3.5, ["X", "Y", "Z (omitted)"]));

      return {
        group,
        stats: {
          "β̂ long": long.b1.toFixed(3),
          "β̂ short (biased)": short.b.toFixed(3),
          "True β": params.beta.toFixed(3),
          "Approx bias": (short.b - params.beta).toFixed(3),
        },
      };
    },
  },

  {
    id: "did",
    title: "Difference-in-Differences",
    tagline: "Parallel trends + post-treatment shift",
    explanation:
      "Treatment group (teal) and control (gray) share parallel pre-trends. After treatment at t=0, treated units shift up by the causal effect τ. DiD estimates τ = (Ȳ_T,post − Ȳ_T,pre) − (Ȳ_C,post − Ȳ_C,pre), removing common time shocks.",
    formulas: [
      { label: "DiD estimand", value: "τ = ΔȲ_T − ΔȲ_C" },
      { label: "Regression", value: "Y = α + βT + γPost + τ(T×Post) + ε" },
      { label: "Assumption", value: "Parallel trends without treatment" },
    ],
    controls: [
      { id: "tau", label: "Treatment effect τ", min: 0, max: 2.5, step: 0.05, value: 1.4 },
      { id: "trend", label: "Common trend", min: -0.5, max: 0.8, step: 0.05, value: 0.25 },
      { id: "noise", label: "Noise", min: 0.05, max: 0.6, step: 0.02, value: 0.18 },
    ],
    build(params) {
      const group = new THREE.Group();
      const rng = mulberry32(2024);
      const nPer = 35;
      const times = [];
      const ysT = [];
      const ysC = [];

      for (let i = 0; i < nPer; i++) {
        const t = i / (nPer - 1) * 8 - 4;
        const post = t >= 0 ? 1 : 0;
        const common = 2 + params.trend * t;
        ysC.push(common + randn(rng) * params.noise);
        ysT.push(common + params.tau * post + randn(rng) * params.noise);
        times.push(t);
      }

      const preT = [];
      const postT = [];
      const preC = [];
      const postC = [];
      times.forEach((t, i) => {
        if (t < 0) {
          preT.push(ysT[i]);
          preC.push(ysC[i]);
        } else {
          postT.push(ysT[i]);
          postC.push(ysC[i]);
        }
      });
      const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
      const did =
        (mean(postT) - mean(preT)) - (mean(postC) - mean(preC));

      const tPos = [];
      const cPos = [];
      times.forEach((t, i) => {
        tPos.push(t, ysT[i], 0.6);
        cPos.push(t, ysC[i], -0.6);
      });
      group.add(makePoints(tPos, COLORS.treated, 0.08));
      group.add(makePoints(cPos, COLORS.control, 0.08));

      const tLine = times.map((t, i) => new THREE.Vector3(t, ysT[i], 0.6));
      const cLine = times.map((t, i) => new THREE.Vector3(t, ysC[i], -0.6));
      group.add(makeLine(tLine, COLORS.treated, 0.5));
      group.add(makeLine(cLine, COLORS.control, 0.5));

      const counterfactual = times.map(
        (t, i) =>
          new THREE.Vector3(
            t,
            ysT[i < nPer / 2 ? i : i] - (t >= 0 ? params.tau : 0),
            0.6
          )
      );
      for (let i = 0; i < times.length; i++) {
        if (times[i] >= 0) {
          counterfactual[i].y = ysT[i] - params.tau;
        } else {
          counterfactual[i].y = ysT[i];
        }
      }
      group.add(makeLine(counterfactual, COLORS.true, 0.35));

      const postLine = [
        new THREE.Vector3(0, -1, -2),
        new THREE.Vector3(0, 5, 2),
      ];
      group.add(makeLine(postLine, COLORS.post, 0.6));

      group.add(makeGrid(10, 16));
      group.add(makeAxes(5, ["Time", "Outcome Y", "Group"]));

      return {
        group,
        stats: {
          "DiD τ̂": did.toFixed(3),
          "True τ": params.tau.toFixed(3),
          "Pre mean Δ": (mean(preT) - mean(preC)).toFixed(3),
        },
        cameraHint: { pos: [2, 6, 10], target: [0, 2, 0] },
      };
    },
  },

  {
    id: "iv",
    title: "Instrumental Variables",
    tagline: "Z shifts X but enters Y only through X",
    explanation:
      "Endogenous X is correlated with the error (confounding). Instrument Z is relevant (correlated with X) and satisfies exclusion (affects Y only via X). The IV slope uses variation in X induced by Z, tracing the causal effect β rather than the biased OLS line.",
    formulas: [
      { label: "Structure", value: "Y = βX + u, X = πZ + v" },
      { label: "2SLS intuition", value: "β̂_IV = Cov(Z,Y) / Cov(Z,X)" },
      { label: "Requirements", value: "Relevance + Exclusion" },
    ],
    controls: [
      { id: "confound", label: "Confounding (Cov(X,u))", min: 0, max: 1.2, step: 0.05, value: 0.75 },
      { id: "pi", label: "First stage π", min: 0.3, max: 1.5, step: 0.05, value: 0.95 },
      { id: "beta", label: "True causal β", min: 0.3, max: 1.5, step: 0.05, value: 0.7 },
    ],
    build(params) {
      const group = new THREE.Group();
      const rng = mulberry32(314);
      const n = 90;
      const zs = [];
      const xs = [];
      const ys = [];

      for (let i = 0; i < n; i++) {
        const z = randn(rng) * 2;
        const u = randn(rng) * params.confound;
        const x = params.pi * z + u + randn(rng) * 0.25;
        const y = params.beta * x + u + randn(rng) * 0.3;
        zs.push(z);
        xs.push(x);
        ys.push(y);
      }

      const ols = ols1d(xs, ys);
      const mx = xs.reduce((a, b) => a + b, 0) / n;
      const my = ys.reduce((a, b) => a + b, 0) / n;
      const mz = zs.reduce((a, b) => a + b, 0) / n;
      let zx = 0;
      let zy = 0;
      let zz = 0;
      for (let i = 0; i < n; i++) {
        zx += (zs[i] - mz) * (xs[i] - mx);
        zy += (zs[i] - mz) * (ys[i] - my);
        zz += (zs[i] - mz) ** 2;
      }
      const ivB = zz === 0 ? 0 : zy / zx;
      const ivA = my - ivB * mx;

      const pos = [];
      xs.forEach((x, i) => pos.push(x, ys[i], zs[i] * 0.4));
      group.add(makePoints(pos, COLORS.data, 0.06));

      const olsPts = [
        new THREE.Vector3(-3, ols.a + ols.b * -3, -1),
        new THREE.Vector3(3, ols.a + ols.b * 3, 1),
      ];
      group.add(makeLine(olsPts, COLORS.biased, 1));

      const ivPts = [
        new THREE.Vector3(-3, ivA + ivB * -3, -1),
        new THREE.Vector3(3, ivA + ivB * 3, 1),
      ];
      group.add(makeLine(ivPts, COLORS.true, 1));

      group.add(makeAxes(3.5, ["X (endog.)", "Y", "Z (instrument)"]));

      return {
        group,
        stats: {
          "β̂ OLS (biased)": ols.b.toFixed(3),
          "β̂ IV": ivB.toFixed(3),
          "True β": params.beta.toFixed(3),
          "First-stage r": (zx / Math.sqrt(zz)).toFixed(3),
        },
      };
    },
  },
];

export function buildConcept(id, params) {
  const concept = concepts.find((c) => c.id === id);
  if (!concept) return null;
  return concept.build(params);
}

export function getDefaultParams(concept) {
  const out = {};
  concept.controls.forEach((c) => {
    out[c.id] = c.value;
  });
  return out;
}

export function disposeGroup(group) {
  if (group) disposeObject(group);
}
