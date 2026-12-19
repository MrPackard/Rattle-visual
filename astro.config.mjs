import { defineConfig } from 'astro/config';

// GitHub Pages sirve el sitio bajo /Rattle-visual/ cuando el repo es público.
export default defineConfig({
  site: 'https://mrpackard.github.io',
  base: '/Rattle-visual',
});
