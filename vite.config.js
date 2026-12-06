import { defineConfig } from 'vite';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// After each build, list the built files in the service worker so the whole game
// is cached on first visit and works offline.
const precache = () => ({
  name: 'precache-list',
  apply: 'build',
  closeBundle() {
    const assets = readdirSync('dist/assets').map((f) => `./assets/${f}`);
    const version = createHash('sha1').update(assets.join()).digest('hex').slice(0, 8);
    const sw = readFileSync('dist/sw.js', 'utf8').replace("const CACHE = 'village-v1';", `const CACHE = 'village-${version}';`).replace('const CORE = [', `const CORE = [${assets.map((a) => `'${a}'`).join(', ')}, `);
    writeFileSync('dist/sw.js', sw);
  },
});

// Relative base so the build works at https://<user>.github.io/xmasvillage/
export default defineConfig({
  base: './',
  plugins: [precache()],
  build: { chunkSizeWarningLimit: 6000 },
});
