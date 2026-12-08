const root = document.querySelector('[data-experiment="construcao-fluxo"]');
const light = document.querySelector('[data-experiment="luz-espectro"]');
const type = document.querySelector('[data-experiment="tipo-ritmo"]');
const form = document.querySelector('[data-experiment="forma-espaco"]');
const print = document.querySelector('[data-experiment="projecao-caracteres"]');

if (root) setup(root);
if (light) lightSpectrum(light);
if (type) typeRhythm(type);
if (form) whenNear(form, () => import('./escultura.js').then((sculpture) => formSpace(form, sculpture)));
if (print) whenNear(print, () => import('./caracteres.js').then((engine) => projectionCharacters(print, engine)));

const wide = matchMedia('(min-width: 56rem)');
document.querySelectorAll('.lab-details').forEach((details) => { details.open = false; });

const index = document.querySelector('.lab-index');
if (index) labIndex(index);

const fill = (input) => input.style.setProperty('--fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
const ranges = () => document.querySelectorAll('.lab-page input[type="range"]');
ranges().forEach(fill);
document.addEventListener('input', (event) => { if (event.target.type === 'range') fill(event.target); });
document.addEventListener('reset', () => requestAnimationFrame(() => ranges().forEach(fill)));

if ('ResizeObserver' in window) {
  const benches = new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) target.parentElement.style.setProperty('--stage-size', `${borderBoxSize[0].blockSize}px`);
  });
  document.querySelectorAll('.lab-bench').forEach((bench) => benches.observe(bench.firstElementChild));
}

function labIndex(nav) {
  const links = Array.from(nav.querySelectorAll('a'));
  const experiments = links.map((link) => document.getElementById(link.hash.slice(1)));
  const list = nav.querySelector('ol');
  const button = document.createElement('button');
  const number = document.createElement('span');
  const name = document.createElement('span');
  const total = document.createElement('span');
  const prefix = document.createElement('span');
  const pad = (value) => String(value).padStart(2, '0');

  list.id = 'experimentos-lista';
  button.type = 'button';
  button.className = 'lab-index-toggle';
  button.setAttribute('aria-controls', list.id);
  prefix.className = 'visually-hidden';
  number.className = 'index';
  total.className = 'lab-index-total';
  button.append(prefix, number, total, name);
  nav.prepend(button);

  const toggle = (open) => {
    nav.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
  };
  const isOpen = () => nav.classList.contains('is-open');

  toggle(false);
  button.addEventListener('click', () => toggle(!isOpen()));
  list.addEventListener('click', (event) => { if (event.target.closest('a')) toggle(false); });
  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      toggle(false);
      button.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => { if (!nav.contains(event.target)) toggle(false); });
  nav.addEventListener('focusout', (event) => { if (event.relatedTarget && !nav.contains(event.relatedTarget)) toggle(false); });
  wide.addEventListener('change', () => toggle(false));

  const intersecting = new Set();
  let current = [];
  function mark() {
    const first = experiments.indexOf(current[0]);
    links.forEach((link, i) => {
      if (current.includes(experiments[i])) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    prefix.textContent = first < 0 ? '' : 'Experimento ';
    number.textContent = first < 0 ? '' : pad(first + 1);
    total.textContent = first < 0 ? '' : ` / ${pad(links.length)} `;
    name.textContent = first < 0 ? 'Experimentos' : links[first].querySelector('.lab-index-name').textContent;
  }

  mark();
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) intersecting.add(entry.target);
      else intersecting.delete(entry.target);
    }
    if (!intersecting.size) return;
    current = experiments.filter((experiment) => intersecting.has(experiment));
    mark();
  }, { rootMargin: '-40% 0px -40% 0px' });
  experiments.forEach((experiment) => observer.observe(experiment));
}

function whenNear(element, callback) {
  if (!('IntersectionObserver' in window)) return callback();
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    callback();
  }, { rootMargin: '50% 0px' });
  observer.observe(element);
}

function setup(root) {
  const NS = 'http://www.w3.org/2000/svg';
  const WIDTH = 1200;
  const HEIGHT = 750;
  const ROWS = 14;
  const COLS = 22;
  const STEP = 10;
  const LENS = 150;

  const svg = root.querySelector('svg');
  const control = root.querySelector('input[type="range"]');
  const lens = svg.querySelector('.lab-lens');
  const accent = svg.querySelector('.lab-accent');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const paths = (group, count) => Array.from({ length: count + 1 }, () => group.appendChild(document.createElementNS(NS, 'path')));
  const columns = paths(svg.querySelector('.lab-grid'), COLS);
  const rows = paths(svg.querySelector('.lab-streams'), ROWS);

  const target = { flow: control.value / 100, x: WIDTH / 2, y: HEIGHT / 2, lens: 0 };
  const state = { ...target };
  let phase = 0;
  let frame = 0;

  function displace(x, y) {
    const { flow } = state;
    let dx = flow * 26 * Math.cos(y * 0.011 + x * 0.004 + phase);
    let dy = flow * 46 * Math.sin(x * 0.0075 + y * 0.006 + phase);

    if (state.lens > 0.001) {
      const ox = x - state.x;
      const oy = y - state.y;
      const distance = Math.hypot(ox, oy) || 1;
      const squared = distance * distance;
      const push = 55 * state.lens * Math.exp(-squared / (2 * LENS * LENS)) * (1 - Math.exp(-squared / 5000));
      dx += (push / distance) * (ox * (1 - flow) - oy * flow);
      dy += (push / distance) * (oy * (1 - flow) + ox * flow);
    }
    return [x + dx, y + dy];
  }

  function line(fixed, horizontal) {
    let d = '';
    const end = (horizontal ? WIDTH : HEIGHT) + STEP * 2;
    for (let t = -STEP * 2; t <= end; t += STEP) {
      const [x, y] = horizontal ? displace(t, fixed) : displace(fixed, t);
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  }

  function draw() {
    rows.forEach((path, index) => path.setAttribute('d', line((index * HEIGHT) / ROWS, true)));
    columns.forEach((path, index) => path.setAttribute('d', line((index * WIDTH) / COLS, false)));

    const [ax, ay] = displace(WIDTH * 0.68, HEIGHT * 0.32);
    accent.setAttribute('x', (ax - 9).toFixed(1));
    accent.setAttribute('y', (ay - 9).toFixed(1));
    lens.setAttribute('cx', state.x.toFixed(1));
    lens.setAttribute('cy', state.y.toFixed(1));
    lens.style.opacity = state.lens.toFixed(3);
    root.style.setProperty('--flow', state.flow.toFixed(3));
  }

  function tick() {
    frame = 0;
    const ease = reduce ? 1 : 0.14;
    let settling = false;

    for (const [key, precision] of [['flow', 0.001], ['lens', 0.001], ['x', 0.5], ['y', 0.5]]) {
      const delta = target[key] - state[key];
      if (Math.abs(delta) > precision) {
        state[key] += delta * ease;
        settling = true;
      } else {
        state[key] = target[key];
      }
    }

    draw();
    if (settling) frame = requestAnimationFrame(tick);
  }

  const request = () => {
    frame ||= requestAnimationFrame(tick);
  };

  function valueText() {
    const value = Number(control.value);
    if (value === 0) return 'Construção';
    if (value === 100) return 'Fluxo';
    return `${value}% fluxo`;
  }

  control.addEventListener('input', () => {
    target.flow = control.value / 100;
    control.setAttribute('aria-valuetext', valueText());
    request();
  });

  function point(event) {
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    if (state.lens < 0.01) {
      state.x = x;
      state.y = y;
    } else {
      phase += Math.hypot(x - target.x, y - target.y) * 0.002;
    }
    Object.assign(target, { x, y, lens: 1 });
    request();
  }

  if (!reduce) {
    svg.addEventListener('pointermove', point, { passive: true });
    svg.addEventListener('pointerdown', point, { passive: true });
    svg.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') return;
      target.lens = 0;
      request();
    });
  }

  control.setAttribute('aria-valuetext', valueText());
  draw();
  root.classList.add('is-ready');
  root.querySelector('.experiment-control').hidden = false;
}

function lightSpectrum(root) {
  const SIZE = 1000;
  const MARGIN = 40;
  const FAR = 1500;
  const PANEL = [[430, 400], [570, 400], [570, 640], [430, 640]];

  const stage = root.querySelector('.light-stage');
  const beams = stage.querySelectorAll('.light-beam');
  const masks = stage.querySelectorAll('mask path');
  const lights = Array.from(stage.querySelectorAll('.light-handle'), (handle, index) => ({
    handle,
    name: handle.textContent,
    x: Number(handle.dataset.x),
    y: Number(handle.dataset.y),
    beam: beams[index],
    glow: beams[index].firstElementChild,
    shadow: masks[index],
    input: root.querySelector(`[data-intensity="${handle.dataset.light}"]`),
  }));
  const dirty = new Set();
  let frame = 0;

  function shadow(x, y) {
    const extend = ([px, py]) => {
      const length = Math.hypot(px - x, py - y) || 1;
      return [px + ((px - x) / length) * FAR, py + ((py - y) / length) * FAR];
    };
    return PANEL.map((a, index) => {
      const b = PANEL[(index + 1) % PANEL.length];
      const quad = [a, b, extend(b), extend(a)];
      const area = quad.reduce((sum, [x1, y1], i) => {
        const [x2, y2] = quad[(i + 1) % quad.length];
        return sum + x1 * y2 - x2 * y1;
      }, 0);
      if (area < 0) quad.reverse();
      return `M${quad.map(([px, py]) => `${Math.round(px)} ${Math.round(py)}`).join('L')}Z`;
    }).join('');
  }

  const zone = (value, names) => names[Math.min(2, Math.floor((value / SIZE) * 3))];

  function draw() {
    frame = 0;
    for (const light of dirty) {
      const intensity = light.input.value / 100;
      light.glow.setAttribute('cx', light.x);
      light.glow.setAttribute('cy', light.y);
      light.glow.setAttribute('r', Math.round(300 + 240 * intensity));
      light.beam.setAttribute('opacity', intensity);
      light.shadow.setAttribute('d', shadow(light.x, light.y));
      light.handle.style.setProperty('--x', light.x);
      light.handle.style.setProperty('--y', light.y);
      light.handle.setAttribute('aria-label', `${light.name}: ${zone(light.x, ['à esquerda', 'ao centro', 'à direita'])}, ${zone(light.y, ['no alto', 'no meio', 'embaixo'])}`);
    }
    dirty.clear();
  }

  function update(light, x, y) {
    light.x = Math.round(Math.min(SIZE - MARGIN, Math.max(MARGIN, x)));
    light.y = Math.round(Math.min(SIZE - MARGIN, Math.max(MARGIN, y)));
    dirty.add(light);
    frame ||= requestAnimationFrame(draw);
  }

  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  for (const light of lights) {
    const { handle } = light;
    const move = (event) => {
      const box = stage.getBoundingClientRect();
      update(light, ((event.clientX - box.left) / box.width) * SIZE, ((event.clientY - box.top) / box.height) * SIZE);
    };

    handle.addEventListener('pointerdown', (event) => {
      handle.setPointerCapture(event.pointerId);
      handle.focus();
      move(event);
    });
    handle.addEventListener('pointermove', (event) => {
      if (handle.hasPointerCapture(event.pointerId)) move(event);
    });
    handle.addEventListener('keydown', (event) => {
      const step = keys[event.key];
      if (!step) return;
      event.preventDefault();
      const distance = event.shiftKey ? 100 : 20;
      update(light, light.x + step[0] * distance, light.y + step[1] * distance);
    });
    light.input.addEventListener('input', () => update(light, light.x, light.y));
    update(light, light.x, light.y);
  }

  draw();
  root.classList.add('is-ready');
  stage.querySelector('.light-handles').hidden = false;
  root.querySelector('.study-controls').hidden = false;
}

function typeRhythm(root) {
  const INTERVALS = [
    ['Segunda menor', 1.067],
    ['Segunda maior', 1.125],
    ['Terça menor', 1.2],
    ['Terça maior', 1.25],
    ['Quarta justa', 1.333],
    ['Quinta justa', 1.5],
    ['Proporção áurea', 1.618],
  ];
  const WIDTHS = [
    [56, 'Ultracondensada'],
    [69, 'Extracondensada'],
    [81, 'Condensada'],
    [94, 'Semicondensada'],
    [106, 'Normal'],
    [119, 'Semiexpandida'],
    [138, 'Expandida'],
    [Infinity, 'Extraexpandida'],
  ];
  const stage = root.querySelector('.type-stage');
  const [ratio, space, rhythm, width, scaled, alternates] = ['ratio', 'space', 'rhythm', 'width', 'scaled', 'alternates']
    .map((name) => root.querySelector(`[data-type="${name}"]`));
  const ratioOutput = root.querySelector('output[for="tipo-proporcao"]');
  const widthOutput = root.querySelector('output[for="tipo-largura"]');
  const number = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3 });

  function describe(input, output, text) {
    output.textContent = text;
    input.setAttribute('aria-valuetext', text);
  }

  function apply() {
    const [name, value] = INTERVALS[ratio.value];
    for (let step = 0; step <= 3; step += 1) {
      stage.style.setProperty(`--s${step}`, (value ** (step - 3)).toFixed(3));
    }
    const spacing = space.value / 100;
    stage.style.setProperty('--tracking', (-0.04 + 0.24 * spacing).toFixed(3));
    stage.style.setProperty('--leading', (1 + 0.35 * spacing).toFixed(3));
    stage.style.setProperty('--rhythm', rhythm.value / 100);
    stage.style.setProperty('--width', width.value);
    stage.style.setProperty('--scaled', Number(scaled.checked));
    stage.style.setProperty('--alternates', Number(alternates.checked));
    describe(ratio, ratioOutput, `${name} · ${number.format(value)}`);
    const method = scaled.checked ? 'Escala horizontal' : WIDTHS.find(([limit]) => width.value < limit)[1];
    describe(width, widthOutput, `${method} · ${width.value}%`);
  }

  const controls = root.querySelector('.study-controls');
  controls.addEventListener('input', apply);
  apply();
  root.classList.add('is-ready');
  controls.hidden = false;
}

function formSpace(root, { DEFAULTS, sculpt, paint }) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = root.querySelector('svg');
  const band = svg.querySelector('.form-band');
  const [back, front] = svg.querySelectorAll('.form-orbit');
  const accent = svg.querySelector('.form-accent');
  const controls = root.querySelector('form');
  const fields = controls.elements;
  const status = controls.querySelector('[role="status"]');
  let frame = 0;
  let clear = 0;
  let ground = '';

  const along = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const degrees = (value) => `${Math.round(value)}°`;
  const { p0, p1, p2, p3, h0, h1 } = DEFAULTS;

  function params() {
    const value = (name) => Number(fields[name].value);
    const bend = value('bend') / 100;
    const width = value('width') / 100;
    const cam = 150000 / value('depth');
    const angle = (value('light') * Math.PI) / 180;
    const reach = Math.hypot(DEFAULTS.light[0], DEFAULTS.light[1]);
    return {
      tw: value('twist') / 100,
      p1: along(along(p0, p3, 1 / 3), p1, bend),
      p2: along(along(p0, p3, 2 / 3), p2, bend),
      h0: h0 * width,
      h1: h1 * width,
      m: value('mesh'),
      n: value('mesh') * 7,
      cam,
      f: (cam * DEFAULTS.f) / DEFAULTS.cam,
      light: [reach * Math.cos(angle), reach * Math.sin(angle), DEFAULTS.light[2]],
    };
  }

  function palette() {
    const style = getComputedStyle(root);
    const token = (name) => style.getPropertyValue(`--sculpt-${name}`).trim();
    return {
      shade: rgb(token('shade')),
      lit: rgb(token('lit')),
      deep: rgb(token('deep')),
      from: rgb(fields.from.value),
      to: rgb(fields.to.value),
      ground: token('ground'),
      grid: token('grid'),
      flow: token('flow'),
      mark: style.getPropertyValue('--color-red').trim(),
    };
  }

  const labels = {
    twist: (value) => degrees((value / 100) * (180 / Math.PI)),
    bend: (value) => `${value}%`,
    width: (value) => `${value}%`,
    mesh: (value) => `${value} linhas`,
    depth: (value) => `${value}%`,
    light: degrees,
  };

  function path(attributes) {
    const element = document.createElementNS(NS, 'path');
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  }

  function draw() {
    frame = 0;
    const sculpture = sculpt(params());
    const colors = palette();
    const nodes = [];
    for (const run of sculpture.band) {
      for (const face of run.faces) {
        const color = paint(face, colors);
        nodes.push(path({ d: face.d, fill: color, stroke: color, 'stroke-width': 0.75 }));
      }
      nodes.push(path({
        d: run.lines,
        fill: 'none',
        stroke: run.build ? colors.grid : colors.flow,
        'stroke-opacity': run.build ? 0.28 : 0.38,
        'vector-effect': 'non-scaling-stroke',
      }));
    }
    band.replaceChildren(...nodes);
    for (const [orbit, d] of [[back, sculpture.back], [front, sculpture.front]]) {
      orbit.setAttribute('d', d);
      orbit.setAttribute('stroke', colors.grid);
    }
    accent.setAttribute('fill', colors.mark);
    ground = colors.ground;

    const length = sculpture.front ? front.getTotalLength() : 0;
    accent.setAttribute('display', length ? 'inline' : 'none');
    if (length) {
      const { x, y } = front.getPointAtLength(length * 0.35);
      accent.setAttribute('x', (x - 8).toFixed(1));
      accent.setAttribute('y', (y - 8).toFixed(1));
    }

    for (const [name, label] of Object.entries(labels)) {
      const text = label(Number(fields[name].value));
      fields[name].labels[0].nextElementSibling.textContent = text;
      fields[name].setAttribute('aria-valuetext', text);
    }
  }

  const request = () => {
    frame ||= requestAnimationFrame(draw);
  };

  function announce(message) {
    status.textContent = message;
    clearTimeout(clear);
    clear = setTimeout(() => { status.textContent = ''; }, 4000);
  }

  function download() {
    const copy = svg.cloneNode(true);
    const [x, y, width, height] = svg.getAttribute('viewBox').split(' ');
    const backdrop = document.createElementNS(NS, 'rect');
    const title = document.createElementNS(NS, 'title');
    for (const [name, value] of Object.entries({ x, y, width, height, fill: ground })) backdrop.setAttribute(name, value);
    title.textContent = 'Forma & Espaço';
    copy.removeAttribute('aria-hidden');
    copy.removeAttribute('focusable');
    copy.setAttribute('width', width);
    copy.setAttribute('height', height);
    copy.prepend(title, backdrop);

    const file = new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'forma-e-espaco.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    announce('Arquivo SVG gerado.');
  }

  controls.addEventListener('input', request);
  controls.addEventListener('reset', () => {
    request();
    announce('Parâmetros restaurados.');
  });
  controls.addEventListener('submit', (event) => event.preventDefault());
  controls.querySelector('[data-export]').addEventListener('click', download);
  new MutationObserver(request).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  root.classList.add('is-ready');
  controls.hidden = false;
  draw();
}

async function projectionCharacters(root, engine) {
  const SETS = {
    sinais: ['Sinais', ' .-:=/|?%#@'],
    letras: ['Letras', ' itcoahdgmM'],
    hachura: ['Hachura', ' .-=/x#'],
  };
  const ASPECT = 0.55;
  const SPIN = 9;
  const ROLL = 0.4;
  const plate = root.querySelector('.print-plate');
  const canvas = plate.querySelector('canvas');
  const context = canvas.getContext('2d');
  const controls = root.querySelector('form');
  const fields = controls.elements;
  const motion = controls.querySelector('[data-motion]');
  const status = controls.querySelector('[role="status"]');
  const note = root.querySelector('[data-print="grid"]');
  const scale = root.querySelector('.print-scale');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const model = engine.createSculpture();
  const tones = document.createElement('canvas');
  const atlas = document.createElement('canvas');
  const probe = document.createElement('span');
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const number = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const measured = new Map();
  let set = '';
  let levels;
  let table;
  let curve;
  let grid;
  let layout;
  let colors;
  let marks = [];
  let yaw = Number(fields.yaw.value);
  let pitch = Number(fields.pitch.value);
  let roll = 0;
  let playing = !reduce;
  let visible = false;
  let frame = 0;
  let last = 0;
  let drag = null;
  let clear = 0;

  probe.hidden = true;
  plate.append(probe);
  pixel.canvas.width = pixel.canvas.height = 1;

  const font = (size) => `500 ${size}px Anybody, Geologica, sans-serif`;
  await document.fonts.load(font(16)).catch(() => {});

  function glyph(target, character, x, y, width, height, color) {
    target.font = font(Math.round(height * 0.8));
    target.fontStretch = 'condensed';
    target.fillStyle = color;
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    const squeeze = Math.min(1, (width * 0.96) / (target.measureText(character).width || 1));
    target.setTransform(squeeze, 0, 0, 1, x + width / 2, y + height / 2);
    target.fillText(character, 0, 0);
    target.setTransform(1, 0, 0, 1, 0, 0);
  }

  function measure(characters) {
    const height = 64;
    const width = Math.round(height * ASPECT);
    const sample = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    sample.canvas.width = width;
    sample.canvas.height = height;
    const ink = Array.from(characters, (character) => {
      sample.clearRect(0, 0, width, height);
      glyph(sample, character, 0, 0, width, height, '#000');
      const { data } = sample.getImageData(0, 0, width, height);
      let sum = 0;
      for (let i = 3; i < data.length; i += 4) sum += data[i];
      return sum / 255 / (width * height);
    });
    const densest = Math.max(...ink);
    return ink.map((value) => value / densest);
  }

  function resolve(token) {
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  }

  function rgb(color) {
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = color;
    pixel.fillRect(0, 0, 1, 1);
    return pixel.getImageData(0, 0, 1, 1).data;
  }

  function paint() {
    const ink = resolve('--color-text');
    const accent = resolve('--color-accent');
    colors = { ink, accent, mark: resolve('--color-mark'), tones: [rgb(ink).slice(0, 3), rgb(accent).slice(0, 3)] };
    colors.dark = document.documentElement.dataset.theme === 'dark';
    layout.glyphs = false;
  }

  function arrange() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    const width = Math.round(plate.clientWidth * ratio);
    const height = Math.round(plate.clientHeight * ratio);
    const rows = Number(fields.rows.value);
    const cellHeight = Math.max(3, Math.floor(height / rows));
    const cellWidth = Math.max(2, Math.round(cellHeight * ASPECT));
    const cols = Math.max(1, Math.floor(width / cellWidth));
    canvas.width = width;
    canvas.height = height;
    tones.width = cols;
    tones.height = rows;
    layout = {
      ratio,
      rows,
      cols,
      cellWidth,
      cellHeight,
      x: Math.floor((width - cols * cellWidth) / 2),
      y: Math.max(0, Math.floor((height - rows * cellHeight) / 2)),
      glyphs: false,
    };
    grid = engine.createGrid(cols, rows, cellWidth / cellHeight);
  }

  function engrave() {
    const characters = SETS[set][1];
    const { cellWidth, cellHeight } = layout;
    atlas.width = cellWidth * characters.length;
    atlas.height = cellHeight * 2;
    const target = atlas.getContext('2d');
    target.clearRect(0, 0, atlas.width, atlas.height);
    [colors.ink, colors.accent].forEach((color, row) => {
      Array.from(characters).forEach((character, i) => glyph(target, character, i * cellWidth, row * cellHeight, cellWidth, cellHeight, color));
    });
    layout.glyphs = true;
  }

  function graduate() {
    marks = Array.from(SETS[set][1], (character, i) => {
      const mark = document.createElement('span');
      mark.textContent = character;
      mark.style.setProperty('--at', levels[i].toFixed(3));
      return mark;
    });
    scale.replaceChildren(...marks.slice(1));
  }

  function choose() {
    if (set === fields.set.value) return;
    set = fields.set.value;
    if (!measured.has(set)) measured.set(set, measure(SETS[set][1]));
    levels = measured.get(set);
    table = engine.characterIndex(levels);
    layout.glyphs = false;
    graduate();
  }

  function draw() {
    if (!layout.glyphs) engrave();
    engine.shape(model, roll);
    engine.rasterize(model, grid, { yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180 });
    engine.tone(model, grid, curve, colors.dark);

    const { cols, rows, cellWidth, cellHeight, x, y } = layout;
    const split = Math.round(cols * (1 - fields.split.value / 100));
    const counts = new Uint32Array(levels.length);
    context.clearRect(0, 0, canvas.width, canvas.height);

    if (split > 0) {
      const image = new ImageData(cols, rows);
      for (let cell = 0; cell < cols * rows; cell += 1) {
        const [r, g, b] = colors.tones[grid.accent[cell]];
        image.data.set([r, g, b, Math.round(Math.min(1, grid.ink[cell]) * 255)], cell * 4);
      }
      tones.getContext('2d').putImageData(image, 0, 0);
      context.imageSmoothingEnabled = false;
      context.drawImage(tones, 0, 0, split, rows, x, y, split * cellWidth, rows * cellHeight);
    }

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const cell = row * cols + col;
        const index = engine.glyphAt(grid, cell, table);
        counts[index] += 1;
        if (col < split || index === 0) continue;
        context.drawImage(atlas, index * cellWidth, grid.accent[cell] * cellHeight, cellWidth, cellHeight, x + col * cellWidth, y + row * cellHeight, cellWidth, cellHeight);
      }
    }

    if (split > 0 && split < cols) {
      const line = Math.max(1, Math.round(layout.ratio));
      const square = 7 * layout.ratio;
      context.fillStyle = colors.mark;
      context.fillRect(x + split * cellWidth - line / 2, y, line, rows * cellHeight);
      context.fillRect(x + split * cellWidth - square / 2, y, square, square);
    }

    const used = Math.max(1, ...counts.slice(1));
    marks.forEach((mark, i) => mark.style.setProperty('--share', (counts[i] / used).toFixed(3)));
  }

  const running = () => playing && visible && !document.hidden;

  function tick(time) {
    frame = 0;
    if (running()) {
      const elapsed = last ? Math.min(0.1, (time - last) / 1000) : 0;
      yaw = (yaw + SPIN * elapsed) % 360;
      roll = (roll + ROLL * elapsed) % (Math.PI * 2);
      last = time;
    } else {
      last = 0;
    }
    draw();
    if (running()) frame = requestAnimationFrame(tick);
  }

  const request = () => {
    frame ||= requestAnimationFrame(tick);
  };

  function describe() {
    const text = {
      yaw: `${Math.round(yaw)}°`,
      pitch: `${Math.round(pitch)}°`.replace('-', '−'),
      rows: `${layout.cols} × ${layout.rows}`,
      contrast: `${fields.contrast.value}%`,
      midtones: `γ ${number.format(2 ** (-fields.midtones.value / 80))}`,
    };
    for (const [name, value] of Object.entries(text)) {
      fields[name].labels[0].nextElementSibling.textContent = value;
      fields[name].setAttribute('aria-valuetext', name === 'rows' ? `${layout.cols} colunas por ${layout.rows} linhas` : value);
    }
    const split = Number(fields.split.value);
    fields.split.setAttribute('aria-valuetext', split === 100 ? 'Somente caracteres' : split === 0 ? 'Somente tons' : `${100 - split}% em tons, ${split}% em caracteres`);
    note.textContent = `${layout.cols} × ${layout.rows} caracteres · ${SETS[set][0]}`;
  }

  function pause() {
    if (playing) {
      playing = false;
      motion.textContent = 'Iniciar movimento';
    }
    fields.yaw.value = Math.round(yaw);
    fields.pitch.value = Math.round(pitch);
    fill(fields.yaw);
    fill(fields.pitch);
    describe();
  }

  function apply() {
    pitch = Number(fields.pitch.value);
    curve = engine.toneCurve(fields.contrast.value / 100, 2 ** (-fields.midtones.value / 80));
    if (Number(fields.rows.value) !== layout.rows) arrange();
    choose();
    describe();
    request();
  }

  function announce(message) {
    status.textContent = message;
    clearTimeout(clear);
    clear = setTimeout(() => { status.textContent = ''; }, 4000);
  }

  function download() {
    const characters = SETS[set][1];
    let text = '';
    for (let row = 0; row < grid.rows; row += 1) {
      for (let col = 0; col < grid.cols; col += 1) text += characters[engine.glyphAt(grid, row * grid.cols + col, table)];
      text += '\n';
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    link.download = 'projecao-e-caracteres.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    announce('Arquivo de texto gerado.');
  }

  controls.addEventListener('input', (event) => {
    if (event.target === fields.yaw) yaw = Number(fields.yaw.value);
    apply();
  });
  for (const type of ['keydown', 'pointerdown']) {
    controls.addEventListener(type, (event) => {
      if (event.target === fields.yaw || event.target === fields.pitch) pause();
    });
  }
  controls.addEventListener('reset', () => requestAnimationFrame(() => {
    yaw = Number(fields.yaw.value);
    roll = 0;
    playing = !reduce;
    motion.textContent = playing ? 'Pausar movimento' : 'Iniciar movimento';
    apply();
    announce('Parâmetros restaurados.');
  }));
  controls.addEventListener('submit', (event) => event.preventDefault());
  controls.querySelector('[data-export]').addEventListener('click', download);
  motion.addEventListener('click', () => {
    if (playing) {
      pause();
    } else {
      playing = true;
      motion.textContent = 'Pausar movimento';
    }
    request();
  });

  plate.addEventListener('pointerdown', (event) => {
    if (event.button > 0) return;
    plate.setPointerCapture(event.pointerId);
    drag = [event.clientX, event.clientY];
  });
  plate.addEventListener('pointermove', (event) => {
    if (!drag || !plate.hasPointerCapture(event.pointerId)) return;
    yaw = (yaw + (event.clientX - drag[0]) * 0.5 + 360) % 360;
    pitch = Math.min(50, Math.max(-50, pitch - (event.clientY - drag[1]) * 0.3));
    drag = [event.clientX, event.clientY];
    pause();
    request();
  });
  for (const type of ['pointerup', 'pointercancel']) plate.addEventListener(type, () => { drag = null; });

  new MutationObserver(() => {
    paint();
    request();
  }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  }).observe(plate);
  document.addEventListener('visibilitychange', request);
  new ResizeObserver(() => {
    arrange();
    describe();
    request();
  }).observe(plate);

  arrange();
  paint();
  motion.textContent = playing ? 'Pausar movimento' : 'Iniciar movimento';
  root.querySelectorAll('.print-tools').forEach((tools) => { tools.hidden = false; });
  root.classList.add('is-ready');
  apply();
}
