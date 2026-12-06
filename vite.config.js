import { defineConfig } from 'vite';

// Relative base so the build works at https://<user>.github.io/xmasvillage/
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 6000 },
});
