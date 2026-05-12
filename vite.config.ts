import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import manifest from './src/manifest.json';
import path from 'path';
import fs from 'fs';

function productionManifestPlugin() {
  return {
    name: 'production-manifest',
    writeBundle() {
      const src = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'src/manifest.json'), 'utf-8'));
      src.background.service_worker = 'assets/background.js';
      // overlay content script maps to assets/overlay.js
      if (src.content_scripts) {
        src.content_scripts = src.content_scripts.map((entry: any) => ({
          ...entry,
          js: entry.js.map((p: string) => `assets/${path.basename(p).replace(/\.(ts|tsx)$/, '')}.js`)
        }));
      }
      fs.writeFileSync(path.resolve(__dirname, 'dist/manifest.json'), JSON.stringify(src, null, 2));
    }
  };
}

export default defineConfig(({ command }) => {
  if (command === 'serve') {
    return {
      plugins: [react(), crx({ manifest: manifest as any })],
      resolve: { alias: { '@': path.resolve(__dirname, './src') } }
    };
  }

  return {
    plugins: [react(), productionManifestPlugin()],
    resolve: { alias: { '@': path.resolve(__dirname, './src') } },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup:      path.resolve(__dirname, 'index.html'),
          background: path.resolve(__dirname, 'src/background/background.ts'),
          overlay:    path.resolve(__dirname, 'src/content/overlay.ts'),
        },
        output: {
          entryFileNames: 'assets/[name].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name].[ext]',
        }
      }
    }
  };
});
