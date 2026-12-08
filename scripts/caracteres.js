const TAU = Math.PI * 2;
const RING = 1;
const WAVE = 0.26;
const SIDE = 0.27;
const HALF_TURNS = 3;
const LOBES = 3;
const SEGMENTS = 240;
const ACROSS = 3;
const CAMERA = 6;
const TILT = 0.55;
const DEPTH_FADE = 0.4;
const FLATTEN = 0.85;
const LIGHT = normalize([-0.7, 0.65, 0.5]);
const HALF = normalize([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
const REACH = RING + WAVE + SIDE * Math.SQRT2;

export const SAMPLES_X = 2;
export const SAMPLES_Y = 4;

function normalize([x, y, z]) {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

export function createSculpture() {
  const stride = ACROSS + 1;
  const perFace = (SEGMENTS + 1) * stride;
  const positions = new Float32Array(perFace * 4 * 3);
  const triangles = new Uint32Array(SEGMENTS * ACROSS * 2 * 4 * 3);
  const accent = new Uint8Array(triangles.length / 3);
  let t = 0;
  for (let face = 0; face < 4; face += 1) {
    for (let i = 0; i < SEGMENTS; i += 1) {
      for (let m = 0; m < ACROSS; m += 1) {
        const a = face * perFace + i * stride + m;
        const b = a + stride;
        triangles.set([a, a + 1, b, b, a + 1, b + 1], t * 3);
        accent[t] = accent[t + 1] = face % 2 === 0;
        t += 2;
      }
    }
  }
  const model = { positions, triangles, accent, roll: NaN };
  shape(model, 0);
  return model;
}

export function shape(model, roll) {
  if (model.roll === roll) return;
  model.roll = roll;
  const { positions } = model;
  let k = 0;
  for (let face = 0; face < 4; face += 1) {
    for (let i = 0; i <= SEGMENTS; i += 1) {
      const theta = (i / SEGMENTS) * TAU;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const center = [RING * cos, WAVE * Math.cos(LOBES * theta), RING * sin];
      const [tx, ty, tz] = normalize([-RING * sin, -LOBES * WAVE * Math.sin(LOBES * theta), RING * cos]);
      const bx = ty * sin;
      const by = tz * cos - tx * sin;
      const bz = -ty * cos;
      const phi = (HALF_TURNS * theta) / 2 + roll + Math.PI / 4;
      const corner = (j) => [Math.cos(phi + (j * Math.PI) / 2), Math.sin(phi + (j * Math.PI) / 2)];
      const [u0, v0] = corner(face);
      const [u1, v1] = corner(face + 1);
      for (let m = 0; m <= ACROSS; m += 1) {
        const s = m / ACROSS;
        const u = SIDE * Math.SQRT2 * (u0 + (u1 - u0) * s);
        const v = SIDE * Math.SQRT2 * (v0 + (v1 - v0) * s);
        positions[k] = center[0] + u * cos + v * bx;
        positions[k + 1] = center[1] + v * by;
        positions[k + 2] = center[2] + u * sin + v * bz;
        k += 3;
      }
    }
  }
}

export function createCells(cols, rows) {
  return {
    cols,
    rows,
    ink: new Float32Array(cols * rows),
    cover: new Float32Array(cols * rows),
    accent: new Uint8Array(cols * rows),
  };
}

export function createGrid(cols, rows, aspect) {
  const width = cols * SAMPLES_X;
  const height = rows * SAMPLES_Y;
  return {
    ...createCells(cols, rows),
    aspect,
    width,
    height,
    depth: new Float32Array(width * height),
    owner: new Int32Array(width * height),
    view: null,
    screen: null,
    shade: null,
    fade: null,
  };
}

export function rasterize(model, grid, { yaw, pitch }) {
  const { positions, triangles } = model;
  const { width, height, depth, owner, aspect, rows } = grid;
  const count = positions.length / 3;
  const triangleCount = triangles.length / 3;
  if (!grid.screen || grid.screen.length !== count * 3) {
    grid.screen = new Float32Array(count * 3);
    grid.view = new Float32Array(count * 3);
  }
  if (!grid.shade || grid.shade.length !== triangleCount) {
    grid.shade = new Float32Array(triangleCount);
    grid.fade = new Float32Array(triangleCount);
  }
  const { view, screen, shade, fade } = grid;

  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);

  const unitsWide = grid.cols * aspect;
  const scale = Math.min(unitsWide / 2 / REACH, rows / 2 / (REACH * FLATTEN)) * 0.92 * ((CAMERA - REACH * 0.4) / CAMERA);
  const toX = SAMPLES_X / aspect;
  const toY = SAMPLES_Y;
  const centerX = width / 2;
  const centerY = height / 2;

  for (let i = 0; i < count; i += 1) {
    const x0 = positions[i * 3];
    const y0 = positions[i * 3 + 1];
    const z0 = positions[i * 3 + 2];
    const x1 = cy * x0 + sy * z0;
    const z1 = -sy * x0 + cy * z0;
    const y2 = cp * y0 - sp * z1;
    const z2 = sp * y0 + cp * z1;
    const y3 = ct * y2 + st * z2;
    const z3 = -st * y2 + ct * z2;
    view[i * 3] = x1;
    view[i * 3 + 1] = y3;
    view[i * 3 + 2] = z3;
    const inverse = 1 / (CAMERA - z3);
    screen[i * 3] = centerX + x1 * CAMERA * inverse * scale * toX;
    screen[i * 3 + 1] = centerY - y3 * CAMERA * inverse * scale * toY;
    screen[i * 3 + 2] = inverse;
  }

  depth.fill(0);
  owner.fill(-1);

  for (let t = 0; t < triangleCount; t += 1) {
    const a = triangles[t * 3] * 3;
    const b = triangles[t * 3 + 1] * 3;
    const c = triangles[t * 3 + 2] * 3;
    const ax = screen[a];
    const ay = screen[a + 1];
    const bx = screen[b];
    const by = screen[b + 1];
    const cx = screen[c];
    const cyy = screen[c + 1];
    const area = (bx - ax) * (cyy - ay) - (by - ay) * (cx - ax);
    if (area >= 0) continue;

    const ux = view[b] - view[a];
    const uy = view[b + 1] - view[a + 1];
    const uz = view[b + 2] - view[a + 2];
    const vx = view[c] - view[a];
    const vy = view[c + 1] - view[a + 1];
    const vz = view[c + 2] - view[a + 2];
    const [nx, ny, nz] = normalize([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
    const diffuse = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    const gloss = Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]) ** 28;
    shade[t] = Math.min(1, 0.16 + 0.8 * diffuse + 0.3 * gloss);
    const z = (view[a + 2] + view[b + 2] + view[c + 2]) / 3;
    fade[t] = 1 - DEPTH_FADE * ((REACH - z) / (2 * REACH));

    const ia = screen[a + 2];
    const ib = screen[b + 2];
    const ic = screen[c + 2];
    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cyy)));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(ay, by, cyy)));
    const inverseArea = 1 / area;

    for (let y = minY; y <= maxY; y += 1) {
      const py = y + 0.5;
      for (let x = minX; x <= maxX; x += 1) {
        const px = x + 0.5;
        const wa = ((cx - bx) * (py - by) - (cyy - by) * (px - bx)) * inverseArea;
        const wb = ((ax - cx) * (py - cyy) - (ay - cyy) * (px - cx)) * inverseArea;
        const wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const d = wa * ia + wb * ib + wc * ic;
        const index = y * width + x;
        if (d <= depth[index]) continue;
        depth[index] = d;
        owner[index] = t;
      }
    }
  }
}

export function tone(model, grid, curve, dark) {
  const { cols, rows, width, owner, shade, fade, ink, cover, accent } = grid;
  const samples = SAMPLES_X * SAMPLES_Y;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      let sum = 0;
      let covered = 0;
      let marked = 0;
      for (let sy = 0; sy < SAMPLES_Y; sy += 1) {
        const base = (row * SAMPLES_Y + sy) * width + col * SAMPLES_X;
        for (let sx = 0; sx < SAMPLES_X; sx += 1) {
          const t = owner[base + sx];
          if (t < 0) continue;
          const light = shade[t];
          sum += curve[Math.round((dark ? light : 1 - light) * 255)] * fade[t];
          covered += 1;
          marked += model.accent[t];
        }
      }
      const cell = row * cols + col;
      ink[cell] = sum / samples;
      cover[cell] = covered / samples;
      accent[cell] = marked * 2 > covered ? 1 : 0;
    }
  }
}

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const encode = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// Reduz amostras RGBA (SAMPLES_X × SAMPLES_Y por célula) a luminosidade, cobertura e cor. A média é feita em luz
// linear e ponderada pela opacidade, para que bordas transparentes não escureçam; o resultado volta à escala
// perceptiva, em que a curva de tom e as densidades dos glifos se distribuem melhor.
export function sampleImage(data, cols, rows) {
  const count = cols * rows;
  const light = new Float32Array(count);
  const cover = new Float32Array(count);
  const color = new Uint8ClampedArray(count * 4);
  const width = cols * SAMPLES_X;
  const samples = SAMPLES_X * SAMPLES_Y;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SAMPLES_Y; sy += 1) {
        let i = ((row * SAMPLES_Y + sy) * width + col * SAMPLES_X) * 4;
        for (let sx = 0; sx < SAMPLES_X; sx += 1, i += 4) {
          const alpha = data[i + 3] / 255;
          r += LINEAR[data[i]] * alpha;
          g += LINEAR[data[i + 1]] * alpha;
          b += LINEAR[data[i + 2]] * alpha;
          a += alpha;
        }
      }
      const cell = row * cols + col;
      cover[cell] = a / samples;
      if (a === 0) continue;
      r /= a;
      g /= a;
      b /= a;
      light[cell] = encode(0.2126 * r + 0.7152 * g + 0.0722 * b);
      color.set([encode(r) * 255, encode(g) * 255, encode(b) * 255, 255], cell * 4);
    }
  }
  return { cols, rows, light, cover, color };
}

// Tinta de cada célula da imagem: com inverse, os caracteres representam a luz, como no tema escuro.
export function toneImage(sample, cells, curve, { brightness, inverse }) {
  const { light, cover } = sample;
  const { ink } = cells;
  for (let cell = 0; cell < ink.length; cell += 1) {
    const value = Math.min(1, Math.max(0, light[cell] + brightness));
    ink[cell] = curve[Math.round((inverse ? value : 1 - value) * 255)] * cover[cell];
  }
}

export function toneCurve(contrast, gamma) {
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i += 1) {
    const value = 0.5 + ((i / 255) ** gamma - 0.5) * contrast;
    curve[i] = Math.min(1, Math.max(0, value));
  }
  return curve;
}

export function characterIndex(levels) {
  const table = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    let best = 0;
    for (let k = 1; k < levels.length; k += 1) {
      if (Math.abs(levels[k] - i / 255) < Math.abs(levels[best] - i / 255)) best = k;
    }
    table[i] = best;
  }
  return table;
}

export function glyphAt(grid, cell, table) {
  const index = table[Math.round(Math.min(1, grid.ink[cell]) * 255)];
  return index === 0 && grid.cover[cell] >= 0.5 ? 1 : index;
}
