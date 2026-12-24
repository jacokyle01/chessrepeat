import { copyFileSync, mkdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser engine (Stockfish 18, lite single-threaded build: ~7MB, and no
// cross-origin isolation headers needed) is served as static files, not
// bundled — it runs in a Web Worker and loads its .wasm from beside its own
// script. Copied out of node_modules into public/ (gitignored) on every dev
// start and build, so it always matches the installed package.
const ENGINE_FILES = ['stockfish-18-lite-single.js', 'stockfish-18-lite-single.wasm'];

const copyEngine = () => ({
  name: 'copy-engine',
  buildStart() {
    mkdirSync('public/engine', { recursive: true });
    for (const file of ENGINE_FILES) {
      copyFileSync(`node_modules/stockfish/bin/${file}`, `public/engine/${file}`);
    }
  },
});

export default defineConfig({
  plugins: [react(), copyEngine()],
});
