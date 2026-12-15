import { defineConfig } from 'vite';
import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

export default defineConfig({
  appType: 'mpa',
  // Editable ZIP uses assets/ and three/ at root for static HTTP and AI Studio.
  plugins: [{
    name: 'yinwu-portable-assets',
    apply: 'build',
    writeBundle({ dir }) {
      if (existsSync('public') || !dir) return;
      for (const folder of ['assets', 'three']) {
        cpSync(folder, resolve(dir, folder), { recursive: true });
      }
    },
  }],
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
  },
  build: {
    outDir: 'dist',
  },
});
