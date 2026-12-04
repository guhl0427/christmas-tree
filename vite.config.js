import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs keep the build portable: it works both at a domain
  // root and under a subpath such as GitHub Pages' /christmas-tree/.
  base: './',
  server: {
    host: true,
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
});
