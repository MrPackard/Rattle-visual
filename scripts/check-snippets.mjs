// Verifica contra el repo oficial, en el commit fijado en snippets/manifest.json:
// - que cada fragmento de Rattle del sitio sea copia textual de las líneas que dice;
// - que cada archivo de `files` tenga la cantidad de líneas que el sitio muestra.
// Si algo difiere, falla.
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../snippets/manifest.json', import.meta.url), 'utf8'));
const cache = new Map();
let failed = 0;

/** Baja un archivo del repo oficial una sola vez. Devuelve null si no se pudo. */
async function upstreamText(source) {
  if (cache.has(source)) return cache.get(source);
  const url = `https://raw.githubusercontent.com/${manifest.repo}/${manifest.commit}/${source}`;
  const res = await fetch(url);
  const text = res.ok ? await res.text() : null;
  if (text === null) console.error(`✗ no pude bajar ${url} (${res.status})`);
  cache.set(source, text);
  return text;
}

for (const s of manifest.snippets) {
  const text = await upstreamText(s.source);
  if (text === null) {
    failed++;
    continue;
  }
  const [from, to] = s.lines;
  const upstream = text.split('\n').slice(from - 1, to).join('\n');
  const local = (await readFile(new URL(`../${s.file}`, import.meta.url), 'utf8')).replace(/\n$/, '');
  if (upstream === local) {
    console.log(`✓ ${s.id} coincide con ${s.source}:${from}-${to}`);
  } else {
    console.error(`✗ ${s.id} no coincide con ${s.source}:${from}-${to}`);
    failed++;
  }
}

for (const f of manifest.files ?? []) {
  const text = await upstreamText(f.source);
  if (text === null) {
    failed++;
    continue;
  }
  const count = text.replace(/\n$/, '').split('\n').length;
  if (count === f.lines) {
    console.log(`✓ ${f.source} tiene ${count} líneas`);
  } else {
    console.error(`✗ ${f.source} tiene ${count} líneas, no ${f.lines}`);
    failed++;
  }
}

if (failed) process.exit(1);
