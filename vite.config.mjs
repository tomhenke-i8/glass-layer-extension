import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;
const tokenOut = 'vite-build-token.js';

export default defineConfig({
  root,
  plugins: [
    viteStaticCopy({
      targets: [
        { src: 'manifest.json', dest: '.' },
        { src: 'background.js', dest: '.' },
        { src: 'content.js', dest: '.' },
        { src: 'pruneDOM.js', dest: '.' },
        { src: 'config.js', dest: '.' },
        { src: 'ghost-paths.js', dest: '.' },
        { src: 'brain-handlers.js', dest: '.' },
        { src: 'brain.js', dest: '.' },
        { src: 'popup.html', dest: '.' },
        { src: 'popup.js', dest: '.' },
        { src: 'styles.css', dest: '.' },
        { src: 'workflows.json', dest: '.' },
        { src: 'icons', dest: '.' },
      ],
    }),
    {
      name: 'glass-layer-remove-vite-token',
      closeBundle() {
        for (const name of [tokenOut, 'vite-build-token.mjs', 'vite-build-token.cjs']) {
          try {
            fs.unlinkSync(path.join(root, 'dist', name));
          } catch {
            /* already gone */
          }
        }
      },
    },
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: path.resolve(root, 'scripts/vite-build-token.js'),
      name: 'GLBuildToken',
      formats: ['es'],
      fileName: 'vite-build-token',
    },
    rollupOptions: {
      output: {
        entryFileNames: tokenOut,
      },
    },
  },
});
