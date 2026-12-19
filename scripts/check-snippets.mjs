// Verifica que cada fragmento de Rattle del sitio sea copia textual del repo oficial,
// en el commit fijado en snippets/manifest.json. Si alguno difiere, falla.
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../snippets/manifest.json', import.meta.url), 'utf8'));
let failed = 0;

for (const s of manifest.snippets) {
  const url = `https://raw.githubusercontent.com/${manifest.repo}/${manifest.commit}/${s.source}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`✗ ${s.id}: no pude bajar ${url} (${res.status})`);
    failed++;
    continue;
  }
  const [from, to] = s.lines;
  const upstream = (await res.text()).split('\n').slice(from - 1, to).join('\n');
  const local = (await readFile(new URL(`../${s.file}`, import.meta.url), 'utf8')).replace(/\n$/, '');
  if (upstream === local) {
    console.log(`✓ ${s.id} coincide con ${s.source}:${from}-${to}`);
  } else {
    console.error(`✗ ${s.id} no coincide con ${s.source}:${from}-${to}`);
    failed++;
  }
}

if (failed) process.exit(1);
