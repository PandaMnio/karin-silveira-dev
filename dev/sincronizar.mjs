import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname, sep } from 'node:path';

const cfg = JSON.parse(readFileSync(new URL('./site.json', import.meta.url), 'utf8'));
const args = process.argv.slice(2);
const check = args.includes('--verificar');
const root = resolve(args.find((a) => !a.startsWith('--')) ?? '.');
const url = cfg.url.replace(/\/+$/, '');
const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SKIP = new Set(['.git', 'node_modules', 'docs', 'dev', '_site']);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (SKIP.has(e.name) ? [] : walk(join(dir, e.name))) : [join(dir, e.name)]);
const files = walk(root);
const rel = (f) => relative(root, f).split(sep).join('/');
const read = (f) => readFileSync(f, 'utf8');
const htmlFiles = files.filter((f) => f.endsWith('.html'));

const current = /<link rel="canonical" href="(https?:\/\/[^/"]+)/.exec(read(join(root, 'index.html')))?.[1];
if (!current) { console.error('index.html: canonical da página inicial não encontrada.'); process.exit(1); }

const locale = cfg.idioma.replace('-', '_');
const sameAs = Object.values(cfg.perfis);

function sync(file, text) {
  if (file.endsWith('robots.txt')) return `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`;
  text = text
    .replace(new RegExp(`${escRe(current)}(?=[/"'<\\s]|$)`, 'g'), url)
    .replace(new RegExp(escRe(encodeURIComponent(current)), 'g'), encodeURIComponent(url));
  if (!file.endsWith('.html')) return text;
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, cfg.email)
    .replace(/wa\.me\/\d+/g, `wa.me/${cfg.telefone.numero}`)
    .replace(/tel:\+\d+/g, `tel:+${cfg.telefone.numero}`)
    .replace(/\(\d{2}\) \d{4,5}-\d{4}/g, cfg.telefone.exibicao)
    .replace(/https:\/\/www\.linkedin\.com\/in\/[^/"<\s]+\/?/g, cfg.perfis.linkedin)
    .replace(/https:\/\/github\.com\/[^/"<\s]+(?=["<])/g, cfg.perfis.github)
    .replace(/(<html lang=")[^"]*/, `$1${cfg.idioma}`)
    .replace(/("inLanguage": ")[^"]*/g, `$1${cfg.idioma}`)
    .replace(/(property="og:locale" content=")[^"]*/, `$1${locale}`)
    .replace(/(property="og:site_name" content=")[^"]*/, `$1${cfg.nome}`)
    .replace(/("@type": "WebSite",[\s\S]*?"name": ")[^"]*/, `$1${cfg.nome}`)
    .replace(/("@type": "Person",[\s\S]*?"name": ")[^"]*/, `$1${cfg.nome}`)
    .replace(/("alternateName": ")[^"]*/g, `$1${cfg.nomeCompleto}`)
    .replace(/("jobTitle": ")[^"]*/g, `$1${cfg.cargo}`)
    .replace(/("sameAs": \[\n)(\s*)[^\]]*?\n(\s*\])/g, (_, a, ind, z) =>
      a + sameAs.map((u) => `${ind}${JSON.stringify(u)}`).join(',\n') + '\n' + z);
}

for (const f of files.filter((f) => /\.(html|xml)$|robots\.txt$/.test(f))) {
  const before = read(f);
  const after = sync(f, before);
  if (after === before) continue;
  if (check) fail(rel(f), 'fora de sincronia com dev/site.json (rode node dev/sincronizar.mjs)');
  else { writeFileSync(f, after); console.log('sincronizado:', rel(f)); }
}
if (!existsSync(join(root, 'robots.txt'))) fail('robots.txt', 'ausente');

const exists = (p) => existsSync(p) && statSync(p).isFile();
const fromUrl = (u) => {
  const { pathname } = new URL(u);
  const p = join(root, decodeURIComponent(pathname));
  return pathname.endsWith('/') ? join(p, 'index.html') : p;
};
const ids = (f) => new Set([...read(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const indexable = new Map();

for (const f of htmlFiles) {
  const name = rel(f);
  const html = read(f);
  const tag = (re) => re.exec(html)?.[1];
  const canonical = tag(/<link rel="canonical" href="([^"]+)"/);
  const refresh = /http-equiv="refresh"/.test(html);
  const noindex = /name="robots" content="[^"]*noindex/.test(html);
  const dir = name === 'index.html' ? '' : name.replace(/index\.html$/, '');

  if (!tag(/<title>([^<]+)<\/title>/)) fail(name, 'sem <title>');
  if (!noindex && !tag(/name="description" content="([^"]+)"/)) fail(name, 'sem description');

  if (!noindex) {
    if (!canonical) fail(name, 'sem canonical');
    else if (refresh) {
      if (!exists(fromUrl(canonical))) fail(name, `canonical aponta para página inexistente: ${canonical}`);
    } else {
      if (canonical !== `${url}/${dir}`) fail(name, `canonical ${canonical} difere do endereço esperado ${url}/${dir}`);
      if (tag(/property="og:url" content="([^"]+)"/) !== canonical) fail(name, 'og:url diferente da canonical');
      indexable.set(canonical, name);
      for (const p of ['property="og:image"', 'name="twitter:image"']) {
        const u = tag(new RegExp(`${p} content="([^"]+)"`));
        if (!u) fail(name, `sem ${p}`);
        else if (!u.startsWith(url + '/') || !exists(fromUrl(u))) fail(name, `${p} inválido: ${u}`);
      }
    }
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(name, `JSON-LD inválido: ${e.message}`); }
  }

  for (const m of html.matchAll(new RegExp(`${escRe(url)}/[^"'<\\s)?#]*`, 'g'))) {
    if (!exists(fromUrl(m[0]))) fail(name, `URL própria sem arquivo: ${m[0]}`);
  }
  for (const m of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    const ref = m[1];
    if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) continue;
    const [path, hash] = ref.split('#');
    let target = f;
    if (path) {
      const p = path.split('?')[0];
      const abs = p.startsWith('/') ? join(root, p) : resolve(dirname(f), p);
      target = p.endsWith('/') ? join(abs, 'index.html') : abs;
    }
    if (!exists(target)) fail(name, `recurso ou link inexistente: ${ref}`);
    else if (hash && target.endsWith('.html') && !ids(target).has(hash)) fail(name, `âncora inexistente: ${ref}`);
  }
}

for (const f of files.filter((f) => f.endsWith('.css'))) {
  for (const m of read(f).matchAll(/url\((['"]?)([^)'"]+)\1\)/g)) {
    if (/^(?:data:|#)/.test(m[2])) continue;
    if (!exists(resolve(dirname(f), m[2].split(/[?#]/)[0]))) fail(rel(f), `recurso inexistente: ${m[2]}`);
  }
}

const sitemapFile = join(root, 'sitemap.xml');
if (!exists(sitemapFile)) fail('sitemap.xml', 'ausente');
else {
  const xml = read(sitemapFile);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const today = new Date().toISOString().slice(0, 10);
  for (const u of locs) if (!indexable.has(u)) fail('sitemap.xml', `URL não indexável ou inexistente: ${u}`);
  for (const [u, n] of indexable) if (!locs.includes(u)) fail('sitemap.xml', `página indexável ausente: ${u} (${n})`);
  if (new Set(locs).size !== locs.length) fail('sitemap.xml', 'URLs duplicadas');
  for (const m of xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1]) || m[1] > today) fail('sitemap.xml', `lastmod inválido: ${m[1]}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problema(s).`);
  process.exit(1);
}
console.log(`ok: ${htmlFiles.length} páginas, ${indexable.size} no sitemap, origem ${url}`);
