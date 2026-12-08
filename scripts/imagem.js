export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_SIDE = 8192;
export const MAX_AREA = 16 * 1024 * 1024;
export const WORKING_SIDE = 2048;

const TYPES = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export class ImageError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const fail = (reason) => { throw new ImageError(reason); };
const ascii = (bytes, at, length) => String.fromCharCode(...bytes.subarray(at, at + length));
const startsWith = (bytes, signature, at = 0) => signature.every((byte, i) => bytes[at + i] === byte);

function within(width, height) {
  if (!(width > 0 && height > 0)) fail('invalid');
  if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_AREA) fail('dimensions');
}

function jpeg(bytes, view) {
  let at = 2;
  let size = null;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) fail('invalid');
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    at += 2;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (marker === 0xd9) break;
    const length = view.getUint16(at);
    if (length < 2 || at + length > bytes.length) fail('invalid');
    const frame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (frame && !size) {
      if (length < 8) fail('invalid');
      size = { width: view.getUint16(at + 5), height: view.getUint16(at + 3) };
    }
    if (marker === 0xda) {
      if (!size) fail('invalid');
      // Nos dados comprimidos, todo 0xFF é seguido de 0x00 ou de um reinício; FF D9 só aparece como fim da imagem.
      for (let i = at + length; i + 1 < bytes.length; i += 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) return size;
      }
      fail('invalid');
    }
    at += length;
  }
  fail('invalid');
}

function png(bytes, view) {
  if (view.getUint32(8) !== 13 || ascii(bytes, 12, 4) !== 'IHDR') fail('invalid');
  const size = { width: view.getUint32(16), height: view.getUint32(20) };
  let at = 8;
  let data = false;
  while (at + 12 <= bytes.length) {
    const length = view.getUint32(at);
    const type = ascii(bytes, at + 4, 4);
    if (length > 0x7fffffff || at + 12 + length > bytes.length) fail('invalid');
    if (type === 'acTL') fail('animated');
    if (type === 'IDAT') data = true;
    if (type === 'IEND') {
      if (!data) fail('invalid');
      return size;
    }
    at += 12 + length;
  }
  fail('invalid');
}

function webp(bytes, view) {
  const end = 8 + view.getUint32(4, true);
  if (end > bytes.length || end < 20) fail('invalid');
  let at = 12;
  let size = null;
  let data = false;
  while (at + 8 <= end) {
    const type = ascii(bytes, at, 4);
    const length = view.getUint32(at + 4, true);
    const body = at + 8;
    if (body + length > end) fail('invalid');
    if (type === 'ANIM' || type === 'ANMF') fail('animated');
    if (at === 12) {
      if (type === 'VP8X') {
        if (length < 10) fail('invalid');
        if (bytes[body] & 0x02) fail('animated');
        size = { width: 1 + (view.getUint32(body + 4, true) & 0xffffff), height: 1 + (view.getUint32(body + 6, true) >>> 8) };
      } else if (type === 'VP8 ') {
        if (length < 10 || (bytes[body] & 1) !== 0 || !startsWith(bytes, [0x9d, 0x01, 0x2a], body + 3)) fail('invalid');
        size = { width: view.getUint16(body + 6, true) & 0x3fff, height: view.getUint16(body + 8, true) & 0x3fff };
      } else if (type === 'VP8L') {
        if (length < 5 || bytes[body] !== 0x2f) fail('invalid');
        const bits = view.getUint32(body + 1, true);
        size = { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
      } else {
        fail('invalid');
      }
    }
    if (type === 'VP8 ' || type === 'VP8L') data = true;
    at = body + length + (length & 1);
  }
  if (!size || !data) fail('invalid');
  return size;
}

// Identifica o formato e lê as dimensões declaradas, recusando estruturas incompletas, animações e excessos.
export function inspect(bytes) {
  if (bytes.length > MAX_BYTES) fail('size');
  if (bytes.length < 24) fail('format');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let format;
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) format = 'jpeg';
  else if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) format = 'png';
  else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') format = 'webp';
  else fail('format');
  const { width, height } = { jpeg, png, webp }[format](bytes, view);
  within(width, height);
  return { format, type: TYPES[format], width, height };
}

// Lê, valida e decodifica o arquivo, devolvendo uma cópia reduzida em canvas. A decodificação usa os bytes já
// validados, e não o arquivo, que poderia mudar entre a leitura e a decodificação.
export async function open(file) {
  if (file.size > MAX_BYTES) fail('size');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const header = inspect(bytes);
  let bitmap;
  try {
    bitmap = await createImageBitmap(new Blob([bytes], { type: header.type }), { imageOrientation: 'from-image' });
  } catch {
    fail('decode');
  }
  try {
    const { width, height } = bitmap;
    const turned = width === header.height && height === header.width;
    if (!turned && (width !== header.width || height !== header.height)) fail('decode');
    within(width, height);
    const scale = Math.min(1, WORKING_SIDE / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { canvas, width, height };
  } finally {
    bitmap.close();
  }
}
