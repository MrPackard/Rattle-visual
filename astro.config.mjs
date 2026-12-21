import { defineConfig } from 'astro/config';

// GitHub Pages sirve el sitio bajo /Rattle-visual/ cuando el repo es público.
export default defineConfig({
  site: 'https://mrpackard.github.io',
  base: '/Rattle-visual',
  // Sin compresión: con ella se pierden espacios entre texto y etiquetas en distintas líneas.
  compressHTML: false,
  // El español queda en la raíz y el inglés en /en/. Qué ve quien llega lo decide src/lib/language-choice.ts.
  i18n: { locales: ['es', 'en'], defaultLocale: 'es' },
});
