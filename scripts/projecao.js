import * as engine from './caracteres.js';
import { announcer, fill, offer } from './bancada.js';

export async function projectionCharacters(root) {
  const SETS = {
    sinais: ['Sinais', ' .-:=/|?%#@'],
    letras: ['Letras', ' itcoahdgmM'],
    hachura: ['Hachura', ' .-=/x#'],
  };
  const ASPECT = 0.55;
  const SPIN = 9;
  const ROLL = 0.4;
  const MAX_COLS = 256;
  const EXPORT_CELL = 24;
  // Luminância relativa em que o fundo contrasta tanto com o branco quanto com o preto.
  const EVEN_CONTRAST = 0.18;
  const UNREADABLE = 'Não foi possível ler a imagem. O arquivo pode estar incompleto ou danificado.';
  const REFUSALS = {
    format: 'Este arquivo não é uma imagem JPEG, PNG ou WebP. Escolha outra imagem.',
    animated: 'Imagens animadas não são aceitas. Escolha uma imagem estática.',
    size: 'A imagem tem mais de 10 MiB. Escolha um arquivo menor.',
    dimensions: 'A imagem passa de 8.192 pixels em um dos lados ou de 16 megapixels. Escolha uma imagem menor.',
  };
  const plate = root.querySelector('.print-plate');
  const canvas = plate.querySelector('canvas');
  const context = canvas.getContext('2d');
  const controls = root.querySelector('form');
  const fields = controls.elements;
  const motion = controls.querySelector('[data-motion]');
  const announce = announcer(controls.querySelector('[role="status"]'));
  const note = root.querySelector('[data-print="grid"]');
  const scale = root.querySelector('.print-scale');
  const input = controls.querySelector('input[type="file"]');
  const pick = controls.querySelector('[data-pick]');
  const remove = controls.querySelector('[data-remove]');
  const info = controls.querySelector('[data-file]');
  const error = controls.querySelector('.print-error');
  const empty = root.querySelector('.print-empty');
  const from = controls.querySelector('[data-split]');
  const sculptureLabel = plate.getAttribute('aria-label');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const model = engine.createSculpture();
  const tones = document.createElement('canvas');
  const hues = document.createElement('canvas');
  const atlas = document.createElement('canvas');
  const layer = document.createElement('canvas').getContext('2d');
  const sampler = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const probe = document.createElement('span');
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const number = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const count = new Intl.NumberFormat('pt-BR');
  const measured = new Map();
  let mode = 'escultura';
  let set = '';
  let calibration = '';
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
  let reader = null;
  let picture = null;
  let cells = null;
  let sample = null;
  let toned = '';
  let queued = null;
  let busy = false;
  let generation = 0;
  const chosen = {};

  probe.hidden = true;
  plate.append(probe);
  pixel.canvas.width = pixel.canvas.height = 1;

  const font = (size, weight = 500) => `${weight} ${size}px Anybody, Geologica, sans-serif`;
  await document.fonts.load(font(16)).catch(() => {});

  function glyph(target, character, x, y, width, height, color, weight) {
    target.font = font(Math.round(height * 0.8), weight);
    target.fontStretch = 'condensed';
    target.fillStyle = color;
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    const squeeze = Math.min(1, (width * 0.96) / (target.measureText(character).width || 1));
    target.setTransform(squeeze, 0, 0, 1, x + width / 2, y + height / 2);
    target.fillText(character, 0, 0);
    target.setTransform(1, 0, 0, 1, 0, 0);
  }

  function measure(characters, weight) {
    const height = 64;
    const width = Math.round(height * ASPECT);
    const sample = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    sample.canvas.width = width;
    sample.canvas.height = height;
    const ink = Array.from(characters, (character) => {
      sample.clearRect(0, 0, width, height);
      glyph(sample, character, 0, 0, width, height, '#000', weight);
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

  const hex = (color) => `#${Array.from(rgb(color).slice(0, 3), (value) => value.toString(16).padStart(2, '0')).join('')}`;

  const luminance = (color) => engine.luminance(rgb(color));

  function paint() {
    const original = { paper: '--print-paper', ink: '--color-text', tint: '--color-accent' };
    for (const [name, token] of Object.entries(original)) {
      if (!chosen[name]) fields[name].value = hex(resolve(token));
    }
    const { paper, ink, tint } = fields;
    const paperLuminance = luminance(paper.value);
    colors = {
      paper: paper.value,
      ink: ink.value,
      accent: tint.value,
      mark: resolve('--color-mark'),
      tones: [rgb(ink.value).slice(0, 3), rgb(tint.value).slice(0, 3)],
      lightInk: luminance(ink.value) > paperLuminance,
      darkPaper: paperLuminance < EVEN_CONTRAST,
    };
    plate.style.backgroundColor = chosen.paper ?? '';
    controls.querySelector('[data-restore-colors]').hidden = Object.keys(chosen).length === 0;
    layout.glyphs = false;
    calibrate();
  }

  const strokeWeight = () => (colors.darkPaper ? 500 : 700);

  const chromatic = () => mode === 'imagem' && fields.color.value === 'chroma';
  const inverted = () => (chromatic() ? colors.darkPaper : colors.lightInk);

  function restoreColors() {
    for (const name of Object.keys(chosen)) delete chosen[name];
    paint();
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
    fit();
  }

  function fit() {
    sample = null;
    if (!picture) {
      cells = null;
      return;
    }
    const { cellWidth, cellHeight } = layout;
    const across = (picture.width / picture.height) * (cellHeight / cellWidth);
    let cols = Math.min(layout.cols, MAX_COLS);
    let rows = Math.round(cols / across);
    if (rows > layout.rows) {
      rows = layout.rows;
      cols = Math.min(cols, Math.round(rows * across));
    }
    cols = Math.max(1, cols);
    rows = Math.max(1, rows);
    cells = engine.createCells(cols, rows);
    cells.x = Math.floor((canvas.width - cols * cellWidth) / 2);
    cells.y = Math.floor((canvas.height - rows * cellHeight) / 2);
  }

  function resample() {
    const { cols, rows } = cells;
    const width = cols * engine.SAMPLES_X;
    const height = rows * engine.SAMPLES_Y;
    sampler.canvas.width = width;
    sampler.canvas.height = height;
    sampler.imageSmoothingQuality = 'high';
    sampler.drawImage(picture.canvas, 0, 0, width, height);
    sample = engine.sampleImage(sampler.getImageData(0, 0, width, height).data, cols, rows);
    hues.width = cols;
    hues.height = rows;
    hues.getContext('2d').putImageData(new ImageData(sample.color, cols, rows), 0, 0);
    toned = '';
  }

  function engrave(target, cellWidth, cellHeight) {
    const characters = SETS[set][1];
    target.width = cellWidth * characters.length;
    target.height = cellHeight * 2;
    const surface = target.getContext('2d');
    surface.clearRect(0, 0, target.width, target.height);
    const weight = strokeWeight();
    [colors.ink, colors.accent].forEach((color, row) => {
      Array.from(characters).forEach((character, i) => glyph(surface, character, i * cellWidth, row * cellHeight, cellWidth, cellHeight, color, weight));
    });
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

  function calibrate() {
    const weight = strokeWeight();
    const key = `${fields.set.value} ${weight}`;
    if (key === calibration) return;
    calibration = key;
    set = fields.set.value;
    if (!measured.has(key)) measured.set(key, measure(SETS[set][1], weight));
    levels = measured.get(key);
    table = engine.characterIndex(levels);
    layout.glyphs = false;
    graduate();
  }

  function switchMode() {
    mode = fields.mode.value;
    root.dataset.mode = mode;
    controls.querySelectorAll('[data-mode]').forEach((element) => { element.hidden = element.dataset.mode !== mode; });
    empty.hidden = mode !== 'imagem' || Boolean(picture);
    from.textContent = mode === 'imagem' ? 'Original' : 'Tons';
    fields.split.setAttribute('aria-label', mode === 'imagem' ? 'Da imagem original aos caracteres' : 'Dos tons aos caracteres');
    if (mode === 'imagem') open();
  }

  const activeCells = () => (mode === 'escultura' ? grid : cells);

  function compute() {
    if (mode === 'escultura') {
      engine.shape(model, roll);
      engine.rasterize(model, grid, { yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180 });
      engine.tone(model, grid, curve, inverted());
      return { cells: grid, x: layout.x, y: layout.y };
    }
    if (!cells) return null;
    if (!sample) resample();
    const inverse = inverted() !== fields.invert.checked;
    const key = [fields.contrast.value, fields.midtones.value, fields.brightness.value, inverse].join();
    if (key !== toned) {
      engine.toneImage(sample, cells, curve, { brightness: fields.brightness.value / 100, inverse });
      toned = key;
    }
    return { cells, x: cells.x, y: cells.y };
  }

  // Na versão cromática, os caracteres são desenhados numa camada à parte e recebem a cor de cada célula por
  // composição, em vez de um glifo por cor.
  function stamp(target, { cells, x, y }, glyphs, cellWidth, cellHeight, start) {
    const chroma = chromatic();
    const surface = chroma ? layer : target;
    if (chroma) {
      layer.canvas.width = target.canvas.width;
      layer.canvas.height = target.canvas.height;
    }
    const { cols, rows, accent } = cells;
    for (let row = 0; row < rows; row += 1) {
      for (let col = start; col < cols; col += 1) {
        const cell = row * cols + col;
        const index = engine.glyphAt(cells, cell, table);
        if (index === 0) continue;
        surface.drawImage(glyphs, index * cellWidth, accent[cell] * cellHeight, cellWidth, cellHeight, x + col * cellWidth, y + row * cellHeight, cellWidth, cellHeight);
      }
    }
    if (!chroma) return;
    layer.globalCompositeOperation = 'source-in';
    layer.imageSmoothingEnabled = false;
    layer.drawImage(hues, start, 0, cols - start, rows, x + start * cellWidth, y, (cols - start) * cellWidth, rows * cellHeight);
    layer.globalCompositeOperation = 'source-over';
    target.drawImage(layer.canvas, 0, 0);
    layer.canvas.width = layer.canvas.height = 0;
  }

  function draw() {
    if (!layout.glyphs) {
      engrave(atlas, layout.cellWidth, layout.cellHeight);
      layout.glyphs = true;
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    const view = compute();
    const counts = new Uint32Array(levels.length);
    if (view) {
      const { cellWidth, cellHeight } = layout;
      const { cols, rows } = view.cells;
      const split = Math.round(cols * (1 - fields.split.value / 100));

      if (split > 0 && mode === 'imagem') {
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.drawImage(picture.canvas, 0, 0, (picture.canvas.width * split) / cols, picture.canvas.height, view.x, view.y, split * cellWidth, rows * cellHeight);
      } else if (split > 0) {
        const image = new ImageData(cols, rows);
        for (let cell = 0; cell < cols * rows; cell += 1) {
          const [r, g, b] = colors.tones[grid.accent[cell]];
          image.data.set([r, g, b, Math.round(Math.min(1, grid.ink[cell]) * 255)], cell * 4);
        }
        tones.getContext('2d').putImageData(image, 0, 0);
        context.imageSmoothingEnabled = false;
        context.drawImage(tones, 0, 0, split, rows, view.x, view.y, split * cellWidth, rows * cellHeight);
      }

      stamp(context, view, atlas, cellWidth, cellHeight, Math.max(0, split));
      for (let cell = 0; cell < cols * rows; cell += 1) counts[engine.glyphAt(view.cells, cell, table)] += 1;

      if (split > 0 && split < cols) {
        const line = Math.max(1, Math.round(layout.ratio));
        const square = 7 * layout.ratio;
        context.fillStyle = colors.mark;
        context.fillRect(view.x + split * cellWidth - line / 2, view.y, line, rows * cellHeight);
        context.fillRect(view.x + split * cellWidth - square / 2, view.y, square, square);
      }
    }

    const used = Math.max(1, ...counts.slice(1));
    marks.forEach((mark, i) => mark.style.setProperty('--share', (counts[i] / used).toFixed(3)));
  }

  const running = () => mode === 'escultura' && playing && visible && !document.hidden;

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

  const signed = (value) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));

  function describe() {
    const { cols, rows } = activeCells() ?? layout;
    const text = {
      yaw: `${Math.round(yaw)}°`,
      pitch: `${Math.round(pitch)}°`.replace('-', '−'),
      rows: `${cols} × ${rows}`,
      contrast: `${fields.contrast.value}%`,
      midtones: `γ ${number.format(2 ** (-fields.midtones.value / 80))}`,
      brightness: signed(Number(fields.brightness.value)),
    };
    for (const [name, value] of Object.entries(text)) {
      fields[name].labels[0].nextElementSibling.textContent = value;
      fields[name].setAttribute('aria-valuetext', name === 'rows' ? `${cols} colunas por ${rows} linhas` : value);
    }
    const split = Number(fields.split.value);
    const before = mode === 'imagem' ? 'na imagem original' : 'em tons';
    fields.split.setAttribute('aria-valuetext', split === 100 ? 'Somente caracteres' : split === 0 ? `Somente ${mode === 'imagem' ? 'a imagem original' : 'tons'}` : `${100 - split}% ${before}, ${split}% em caracteres`);
    note.textContent = `${cols} × ${rows} caracteres · ${SETS[set][0]}`;
    if (mode === 'escultura') plate.setAttribute('aria-label', sculptureLabel);
    else plate.setAttribute('aria-label', cells ? `Imagem escolhida, representada por ${cols} colunas e ${rows} linhas de caracteres.` : 'Nenhuma imagem escolhida.');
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
    if (fields.mode.value !== mode) switchMode();
    controls.querySelector('[data-ink]').hidden = chromatic();
    calibrate();
    describe();
    request();
  }

  function save(blob, name, message) {
    offer(blob, name);
    announce(message);
  }

  const basename = () => (mode === 'escultura' ? 'projecao-e-caracteres' : 'imagem-em-caracteres');

  function exportText() {
    const view = activeCells();
    if (!view) return announce('Escolha uma imagem antes de exportar.');
    const characters = SETS[set][1];
    let text = '';
    for (let row = 0; row < view.rows; row += 1) {
      for (let col = 0; col < view.cols; col += 1) text += characters[engine.glyphAt(view, row * view.cols + col, table)];
      text += '\n';
    }
    save(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${basename()}.txt`, 'Arquivo de texto gerado.');
  }

  // A imagem exportada é uma folha nova, com células de tamanho fixo: não depende da tela nem carrega nada do
  // arquivo original além dos tons já calculados.
  function exportImage() {
    const view = activeCells();
    if (!view) return announce('Escolha uma imagem antes de exportar.');
    const cellHeight = EXPORT_CELL;
    const cellWidth = Math.round(EXPORT_CELL * ASPECT);
    const sheet = document.createElement('canvas');
    const glyphs = document.createElement('canvas');
    sheet.width = view.cols * cellWidth + 2 * cellHeight;
    sheet.height = view.rows * cellHeight + 2 * cellHeight;
    const surface = sheet.getContext('2d');
    surface.fillStyle = colors.paper;
    surface.fillRect(0, 0, sheet.width, sheet.height);
    engrave(glyphs, cellWidth, cellHeight);
    stamp(surface, { cells: view, x: cellHeight, y: cellHeight }, glyphs, cellWidth, cellHeight, 0);
    glyphs.width = glyphs.height = 0;
    const name = `${basename()}.png`;
    sheet.toBlob((blob) => {
      sheet.width = sheet.height = 0;
      if (blob) save(blob, name, 'Imagem PNG gerada.');
      else announce('Não foi possível gerar a imagem PNG.');
    }, 'image/png');
  }

  function open() {
    reader ||= import('./imagem.js').catch((problem) => {
      reader = null;
      throw problem;
    });
    return reader;
  }

  function release(result) {
    if (result) result.canvas.width = result.canvas.height = 0;
  }

  function adopt(result) {
    release(picture);
    picture = result;
    error.textContent = '';
    info.textContent = `${count.format(result.width)} × ${count.format(result.height)} pixels`;
    info.hidden = false;
    remove.hidden = false;
    pick.textContent = 'Trocar imagem';
    empty.hidden = true;
    fit();
    describe();
    request();
    announce('Imagem carregada.');
  }

  // Uma leitura por vez e no máximo uma escolha à espera: escolhas sucessivas substituem a que aguarda, e
  // resultados de escolhas superadas ou removidas são descartados.
  async function load() {
    busy = true;
    while (queued) {
      const file = queued;
      const turn = generation;
      queued = null;
      announce('Lendo a imagem…');
      try {
        const result = await (await open()).open(file);
        if (turn === generation) adopt(result);
        else release(result);
      } catch (problem) {
        if (turn !== generation) continue;
        error.textContent = REFUSALS[problem?.reason] ?? UNREADABLE;
        announce('');
      }
    }
    busy = false;
  }

  function discard() {
    generation += 1;
    queued = null;
    release(picture);
    picture = null;
    cells = null;
    sample = null;
    toned = '';
    sampler.canvas.width = sampler.canvas.height = 0;
    hues.width = hues.height = 0;
    info.textContent = '';
    info.hidden = true;
    remove.hidden = true;
    pick.textContent = 'Escolher imagem';
    error.textContent = '';
    empty.hidden = mode !== 'imagem';
    describe();
    request();
    pick.focus();
    announce('Imagem removida.');
  }

  input.addEventListener('change', () => {
    const [file] = input.files;
    input.value = '';
    if (!file) return;
    queued = file;
    generation += 1;
    if (!busy) load();
  });
  pick.addEventListener('click', () => input.click());
  empty.addEventListener('click', () => input.click());
  remove.addEventListener('click', discard);

  controls.addEventListener('input', (event) => {
    const { target } = event;
    if (target === input) return;
    if (target === fields.yaw) yaw = Number(fields.yaw.value);
    if (target.type === 'color') {
      chosen[target.name] = target.value;
      paint();
    }
    apply();
  });
  controls.querySelector('[data-restore-colors]').addEventListener('click', () => {
    restoreColors();
    fields.paper.focus();
    request();
    announce('Cores originais restauradas.');
  });
  for (const type of ['keydown', 'pointerdown']) {
    controls.addEventListener(type, (event) => {
      if (event.target === fields.yaw || event.target === fields.pitch) pause();
    });
  }
  controls.addEventListener('reset', () => requestAnimationFrame(() => {
    fields.mode.value = mode;
    yaw = Number(fields.yaw.value);
    roll = 0;
    playing = !reduce;
    motion.textContent = playing ? 'Pausar movimento' : 'Iniciar movimento';
    restoreColors();
    apply();
    announce('Parâmetros restaurados.');
  }));
  controls.addEventListener('submit', (event) => event.preventDefault());
  controls.querySelector('[data-export="txt"]').addEventListener('click', exportText);
  controls.querySelector('[data-export="png"]').addEventListener('click', exportImage);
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
    if (event.button > 0 || mode !== 'escultura') return;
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
