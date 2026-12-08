/**
 * Vite configuration for the Vue frontend.
 *   npm run dev     dev server on :5173 with hot reload; /api is proxied to the Express server on :8080
 *   npm run build   production build written to public/, which Express serves
 *   npm test        unit and component tests (Vitest + jsdom)
 */
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  root: 'frontend',
  plugins: [vue()],
  build: { outDir: '../public', emptyOutDir: true },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8080' } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.js'],
    setupFiles: ['./tests/setup.js'],
  },
});
