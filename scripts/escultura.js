export const WIDTH = 1600;
export const HEIGHT = 900;

export const DEFAULTS = {
  p0: [-1250, -330, 120], p1: [0, -560, 300], p2: [1000, 200, 0], p3: [300, 600, -300],
  twistStart: -0.35, twist: 3.0, twistFrom: 0.3, twistTo: 0.75,
  halfWidthStart: 230, halfWidthEnd: 120, narrowFrom: 0.3, taper: 0.6,
  orbitAt: 0.5, orbitScale: 1.8, offsetY: 0,
  samples: 84, lanes: 12, camera: 1500, focal: 1250,
  light: [-0.45, 0.75, 0.5],
};

const ORBIT_STEPS = 96;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (a) => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((value, k) => lerp(value, b[k], t));
const hex = (color) => `#${color.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
const coordinates = ([x, y]) => `${Math.round(x)} ${Math.round(y)}`;

function smoothstep(from, to, x) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// Mesma mistura linear em sRGB que o CSS do hero faz com color-mix().
export function paint({ build, k, g }, { shade, lit, deep, from, to }) {
  return hex(build ? mix(shade, lit, k) : mix(deep, mix(from, to, g), k));
}

// Devolve a fita em trechos na ordem do pintor (faces com iluminação k e posição g ao longo do fluxo, ambas
// entre 0 e 1, e linhas de cada trecho) e a órbita dividida em metade de trás e da frente, como caminhos SVG.
export function sculpt(options = {}) {
  const settings = { ...DEFAULTS, ...options };
  const { p0, p1, p2, p3, samples, lanes } = settings;

  const center = (t) => {
    const u = 1 - t;
    const weights = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [0, 1, 2].map((axis) => weights[0] * p0[axis] + weights[1] * p1[axis] + weights[2] * p2[axis] + weights[3] * p3[axis]);
  };
  const tangentAt = (t) => normalize(subtract(center(t + 1e-3), center(t - 1e-3)));
  const twistAt = (t) => settings.twistStart + settings.twist * smoothstep(settings.twistFrom, settings.twistTo, t);
  const halfWidthAt = (t) => lerp(settings.halfWidthStart, settings.halfWidthEnd, smoothstep(settings.narrowFrom, 1, t))
    * (1 - settings.taper * smoothstep(settings.twistTo, 1, t));

  const frame = (t) => {
    const tangent = tangentAt(t);
    const angle = twistAt(t);
    const raw = [0, Math.sin(angle), Math.cos(angle)];
    const across = normalize(subtract(raw, scale(tangent, dot(raw, tangent))));
    return { tangent, across, normal: cross(tangent, across) };
  };
  const surface = (t, s) => add(center(t), scale(frame(t).across, s * halfWidthAt(t)));
  const project = (point) => {
    const k = settings.focal / (settings.camera - point[2]);
    return [WIDTH / 2 + point[0] * k, HEIGHT / 2 + settings.offsetY - point[1] * k];
  };
  const at = (t, s) => coordinates(project(surface(t, s)));

  const steps = Array.from({ length: samples + 1 }, (_, i) => i / samples);
  const offsets = Array.from({ length: lanes + 1 }, (_, j) => -1 + (2 * j) / lanes);

  // Réguas transversais: espaçamento igual ao das linhas (células quadradas) e depois cada vez mais esparsas.
  const rulings = [];
  let travelled = 0;
  let nextRuling = 0;
  let spacing = 0;
  for (let i = 1; i <= samples; i += 1) {
    const t = steps[i];
    travelled += Math.hypot(...subtract(center(t), center(steps[i - 1])));
    const cell = (2 * halfWidthAt(t)) / lanes;
    if (!spacing) spacing = cell;
    if (travelled >= nextRuling) {
      rulings.push(i);
      spacing = t < 0.34 ? cell : spacing * 1.55;
      nextRuling = travelled + spacing;
    }
    if (t > 0.62) break;
  }

  const light = normalize(settings.light);
  const eye = [0, 0, settings.camera];
  const facing = (t) => dot(frame(t).normal, subtract(eye, center(t)));
  const startSide = Math.sign(facing(0));

  const segments = steps.slice(0, -1).map((start, i) => {
    const middle = (start + steps[i + 1]) / 2;
    const build = middle < settings.twistTo && Math.sign(facing(middle)) === startSide;
    const exposure = Math.abs(dot(frame(middle).normal, light));
    return {
      i,
      build,
      depth: center(middle)[2],
      k: build ? exposure * 0.8 : 0.35 + 0.65 * exposure,
      g: smoothstep(0.35, 0.9, middle),
    };
  });

  const runs = [];
  for (const segment of [...segments].sort((a, b) => a.depth - b.depth)) {
    const run = runs.at(-1);
    if (run && run.build === segment.build && (segment.i === run.last + 1 || segment.i === run.first - 1)) {
      run.first = Math.min(run.first, segment.i);
      run.last = Math.max(run.last, segment.i);
    } else {
      runs.push({ first: segment.i, last: segment.i, build: segment.build });
    }
  }

  const band = runs.map(({ first, last, build }) => {
    const faces = [];
    for (let i = first; i <= last; i += 1) {
      const outline = [at(steps[i], -1), at(steps[i + 1], -1), at(steps[i + 1], 1), at(steps[i], 1)];
      faces.push({ build, k: segments[i].k, g: segments[i].g, d: `M${outline.join('L')}Z` });
    }
    const span = Array.from({ length: last - first + 2 }, (_, k) => first + k);
    let lines = '';
    for (const s of offsets) lines += `M${span.map((i) => at(steps[i], s)).join('L')}`;
    if (build) {
      for (const i of rulings) {
        if (i >= first && i <= last + 1) lines += `M${at(steps[i], -1)}L${at(steps[i], 1)}`;
      }
    }
    return { build, faces, lines };
  });

  const radius = halfWidthAt(settings.orbitAt) * settings.orbitScale;
  const { tangent } = frame(settings.orbitAt);
  const side = normalize(cross(tangent, [0, 1, 0]));
  const up = cross(tangent, side);
  const hub = center(settings.orbitAt);
  const orbit = (step) => {
    const angle = (step / ORBIT_STEPS) * Math.PI * 2;
    return add(hub, add(scale(side, radius * Math.cos(angle)), scale(up, radius * Math.sin(angle))));
  };
  const inFront = (step) => orbit(step)[2] > hub[2];
  const trace = (from, to) => `M${Array.from({ length: to - from + 1 }, (_, i) => coordinates(project(orbit(from + i)))).join('L')}`;

  // Começa onde a órbita passa para a frente, para que cada metade seja um traço contínuo.
  const frontStart = Array.from({ length: ORBIT_STEPS }, (_, step) => step).find((step) => inFront(step) && !inFront(step - 1));
  if (frontStart === undefined) return { band, front: '', back: trace(0, ORBIT_STEPS) };
  let frontEnd = frontStart;
  while (inFront(frontEnd)) frontEnd += 1;
  return { band, front: trace(frontStart, frontEnd), back: trace(frontEnd, frontStart + ORBIT_STEPS) };
}
