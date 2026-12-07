// Os experimentos só redesenham em resposta à interação.
const root = document.querySelector('[data-experiment="construcao-fluxo"]');
const light = document.querySelector('[data-experiment="luz-espectro"]');
const type = document.querySelector('[data-experiment="tipo-ritmo"]');
const form = document.querySelector('[data-experiment="forma-espaco"]');

if (root) setup(root);
if (light) lightSpectrum(light);
if (type) typeRhythm(type);
if (form) whenNear(form, () => import('./escultura.js').then((sculpture) => formSpace(form, sculpture)));

// Explicações recolhidas, para o palco e os controles virem primeiro; sem JS, ficam abertas.
const wide = matchMedia('(min-width: 56rem)');
document.querySelectorAll('.lab-details').forEach((details) => { details.open = false; });

const index = document.querySelector('.lab-index');
if (index) labIndex(index);

// A trilha mostra o trecho preenchido até o valor; nem todos os navegadores o desenham num controle estilizado.
const fill = (input) => input.style.setProperty('--fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
const ranges = () => document.querySelectorAll('.lab-page input[type="range"]');
ranges().forEach(fill);
document.addEventListener('input', (event) => { if (event.target.type === 'range') fill(event.target); });
document.addEventListener('reset', () => requestAnimationFrame(() => ranges().forEach(fill)));

// Com o palco fixo, o foco pelo teclado precisa parar abaixo dele, e não encoberto: a altura vai para o CSS.
if ('ResizeObserver' in window) {
  const benches = new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) target.parentElement.style.setProperty('--stage-size', `${borderBoxSize[0].blockSize}px`);
  });
  document.querySelectorAll('.lab-bench').forEach((bench) => benches.observe(bench.firstElementChild));
}

// Atual é todo experimento que cruza a faixa central da tela; entre experimentos, vale o último.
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

  // Fluxo: ondas que se cruzam. Lente: afasta (construção) ou gira (fluxo) as linhas.
  function displace(x, y) {
    const { flow } = state;
    let dx = flow * 26 * Math.cos(y * 0.011 + x * 0.004 + phase);
    let dy = flow * 46 * Math.sin(x * 0.0075 + y * 0.006 + phase);

    if (state.lens > 0.001) {
      const ox = x - state.x;
      const oy = y - state.y;
      const distance = Math.hypot(ox, oy) || 1;
      // Some no centro, para as linhas se abrirem sem dobrar.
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

  // O movimento do ponteiro também faz a corrente avançar.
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
    // No toque, a lente permanece onde foi tocada.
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

  // A sombra é a união das faces do painel estendidas para longe da luz.
  function shadow(x, y) {
    const extend = ([px, py]) => {
      const length = Math.hypot(px - x, py - y) || 1;
      return [px + ((px - x) / length) * FAR, py + ((py - y) / length) * FAR];
    };
    return PANEL.map((a, index) => {
      const b = PANEL[(index + 1) % PANEL.length];
      const quad = [a, b, extend(b), extend(a)];
      // Mesma orientação em todas, para que a regra nonzero as una.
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
  // Classes de largura da Anybody (50, 62,5 … 150), com limites a meio caminho entre elas.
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

  // Curvatura afasta os pontos de controle da corda entre as pontas; perspectiva aproxima a câmera sem mudar a escala no plano z = 0.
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

  // Os tokens --sculpt-* do tema atual, em hex, para que o SVG exportado leve as cores resolvidas.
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

  // Atributos de apresentação, para que o SVG exportado não dependa da folha de estilo.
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
  // Os valores voltam ao padrão depois do evento; o redesenho no próximo quadro já os encontra.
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
