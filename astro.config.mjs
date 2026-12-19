import { defineConfig } from 'astro/config';

// GitHub Pages sirve el sitio bajo /rattle-visual/ cuando el repo es público.
export default defineConfig({
  site: 'https://mrpackard.github.io',
  base: '/rattle-visual',
});
