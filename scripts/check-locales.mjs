// Compara las dos versiones ya construidas de la página (dist/index.html y dist/en/index.html).
// Tienen que mostrar lo mismo en dos idiomas: los mismos links a las fuentes, el mismo código
// de Rattle, las mismas palabras del glosario y los mismos elementos interactivos. Y en la
// versión en inglés no puede quedar texto en español. Correr después de `npm run build`.
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../dist/${path}`, import.meta.url), 'utf8');
const [es, en] = await Promise.all([read('index.html'), read('en/index.html')]);

const body = (html) => html.slice(html.indexOf('<main')).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
const all = (html, pattern) => [...body(html).matchAll(pattern)].map((match) => match[1] ?? match[0]).sort();
const failures = [];

/** Lo que aparece más veces en una lista que en la otra. */
function missing(from, to) {
  const left = [...to];
  return from.filter((item) => {
    const index = left.indexOf(item);
    if (index >= 0) left.splice(index, 1);
    return index < 0;
  });
}

const SAME = {
  'links a fuentes': /href="(https:[^"]+)"/g,
  'palabras del glosario': /data-term="([^"]+)"/g,
  ids: /\bid="([^"]+)"/g,
  'fragmentos de código': /<pre[^>]*>([\s\S]*?)<\/pre>/g,
  'partes interactivas': /\bdata-(?!text|astro)[a-z-]+="[^"]*"/g,
};
// Las marcas de los botones de código y las palabras de las variantes cambian con el idioma; el código, no.
const plainCode = (item) => item.replace(/<span class="vh"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/\((se borra|deleted)\)/, '');

for (const [name, pattern] of Object.entries(SAME)) {
  const [inSpanish, inEnglish] = [all(es, pattern), all(en, pattern)].map((items) => (name === 'fragmentos de código' ? items.map(plainCode) : items));
  if (inSpanish.length === 0) failures.push(`No encontré ${name} en la versión en español: ¿cambió el HTML?`);
  for (const item of missing(inSpanish, inEnglish)) failures.push(`Solo en español, ${name}: ${item.slice(0, 120)}`);
  for (const item of missing(inEnglish, inSpanish)) failures.push(`Solo en inglés, ${name}: ${item.slice(0, 120)}`);
}

// Restos de español: acentos y signos propios, y palabras muy comunes que no existen en inglés.
const SPANISH = /[áéíóúñ¿¡]|(?<![\w.-])(el|la|los|las|una|que|del|con|para|por|es|esta|cada|sin|más|Fuente)(?![\w.-])/i;
const visible = body(en).replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<code[^>]*>[^<]*<\/code>/g, '');
const texts = [
  ...visible.replace(/<[^>]+>/g, '\n').split('\n'),
  ...[...visible.matchAll(/(?:aria-label|title|alt|content)="([^"]+)"/g)].map((match) => match[1]),
  ...[...en.slice(0, en.indexOf('<main')).matchAll(/<title>([^<]+)|(?:content|aria-label)="([^"]+)"/g)].map((match) => match[1] ?? match[2]),
];
for (const text of texts.map((line) => line.trim())) if (SPANISH.test(text)) failures.push(`Quedó en español: ${text.slice(0, 160)}`);

if (failures.length > 0) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log('✓ Las versiones en español y en inglés muestran las mismas fuentes, código y elementos interactivos');
