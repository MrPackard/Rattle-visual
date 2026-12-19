import { defineConfig } from 'astro/config';

// GitHub Pages sirve el sitio bajo /Rattle-visual/ cuando el repo es público.
export default defineConfig({
  site: 'https://mrpackard.github.io',
  base: '/Rattle-visual',
  // Sin compresión: con ella se pierden espacios entre texto y etiquetas en distintas líneas.
  compressHTML: false,
});
