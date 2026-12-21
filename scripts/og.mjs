// Genera public/og.png y public/og-en.png (1200×627), las imágenes que muestran LinkedIn y otras redes,
// a partir del artboard "Imagen para LinkedIn" del diseño. Correr con: npm run og
import { readFile, writeFile } from 'node:fs/promises';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const font = (pkg, file) => readFile(new URL(`../node_modules/@fontsource/${pkg}/files/${file}`, import.meta.url));
const fonts = [
  { name: 'Unbounded', data: await font('unbounded', 'unbounded-latin-800-normal.woff'), weight: 800 },
  { name: 'Unbounded', data: await font('unbounded', 'unbounded-latin-900-normal.woff'), weight: 900 },
  { name: 'JetBrains Mono', data: await font('jetbrains-mono', 'jetbrains-mono-latin-600-normal.woff'), weight: 600 },
];

const proof = '#D7FF3A';
const h = (type, style, ...children) => ({ type, props: { style, children: children.length === 1 ? children[0] : children } });

const dots = Array.from({ length: 40 }, (_, i) =>
  h('div', { width: 22, height: 22, borderRadius: 11, background: i < 30 ? proof : '#2E2D27' }),
);

const VERSIONS = [
  {
    file: 'og.png',
    brand: 'explicado',
    lines: ['Un test prueba algunos casos.', 'Una demostración, todos.'],
    sub: 'El lenguaje de Anthropic con contratos demostrados, comparado con Rust y TypeScript',
  },
  {
    file: 'og-en.png',
    brand: 'explained',
    lines: ['A test checks some cases.', 'A proof covers them all.'],
    sub: "Anthropic's language with proven contracts, compared with Rust and TypeScript",
  },
];

const tree = ({ brand, lines, sub }) => h(
  'div',
  { width: 1200, height: 627, padding: 64, display: 'flex', gap: 48, background: '#0A0A0B', color: '#EDEAE3' },
  h(
    'div',
    { width: 724, height: 499, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' },
    h('div', { display: 'flex', fontFamily: 'Unbounded', fontWeight: 800, fontSize: 22, letterSpacing: 1 }, 'RATTLE', h('span', { color: proof }, '/'), brand),
    h(
      'div',
      { display: 'flex', flexDirection: 'column', fontFamily: 'Unbounded', fontWeight: 900, fontSize: 50, lineHeight: 1.08 },
      h('span', {}, lines[0]),
      h('span', { color: proof }, lines[1]),
    ),
    h('div', { display: 'flex', fontFamily: 'JetBrains Mono', fontWeight: 600, fontSize: 18, lineHeight: 1.4, color: '#9C978E' }, sub),
  ),
  h(
    'div',
    { width: 300, flexShrink: 0, height: 499, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end' },
    // ∀ dibujada a mano: la tipografía no trae ese carácter en su subconjunto latino.
    { type: 'svg', props: { width: 240, height: 260, viewBox: '0 0 240 260', children: [
      { type: 'path', props: { d: 'M0 0 H52 L120 196 L188 0 H240 L146 260 H94 Z', fill: proof } },
      { type: 'rect', props: { x: 44, y: 70, width: 152, height: 44, fill: proof } },
    ] } },
    h('div', { display: 'flex', flexWrap: 'wrap', gap: 8, width: 300 }, ...dots),
  ),
);

for (const version of VERSIONS) {
  const svg = await satori(tree(version), { width: 1200, height: 627, fonts });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  await writeFile(new URL(`../public/${version.file}`, import.meta.url), png);
  console.log(`public/${version.file}: ${png.length} bytes`);
}
