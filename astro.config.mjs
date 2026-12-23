import { defineConfig } from 'astro/config';

// Static exhibition. Deploys at the root by default; set ASTRO_BASE=/secured/
// when publishing to a GitHub Pages project site served from a sub-path.
export default defineConfig({
  site: 'https://theawakener0.github.io/secured',
  base: process.env.ASTRO_BASE || '/',
  output: 'static',
});
