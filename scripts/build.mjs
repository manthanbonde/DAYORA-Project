import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const buildStamp = Date.now().toString(36);
rmSync('public/bundles/chunks', { recursive: true, force: true });
mkdirSync('public/bundles', { recursive: true });
copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'public/bundles/pdf.worker.min.js');
copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'public/bundles/pdf.worker.min.mjs');

await esbuild.build({
  entryPoints: {
    web: 'src/main.tsx',
    'app-auth': 'src/app-bridge.tsx',
  },
  outdir: 'public/bundles',
  bundle: true,
  minify: true,
  sourcemap: false,
  format: 'esm',
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  target: ['es2022'],
  jsx: 'automatic',
  loader: {
    '.css': 'css',
    '.webp': 'file',
    '.svg': 'dataurl',
    '.woff2': 'file',
    '.woff': 'file',
    '.ttf': 'file',
  },
  define: {
    'process.env.NODE_ENV': '"production"',
    '__DAYORA_PDF_WORKER_SRC__': JSON.stringify(`/bundles/pdf.worker.min.js?v=${buildStamp}`),
  },
});

const indexHtml = readFileSync('public/index.html', 'utf8')
  .replace(/\/bundles\/web\.css(\?v=[a-z0-9]+)?/g, `/bundles/web.css?v=${buildStamp}`)
  .replace(/\/bundles\/web\.js(\?v=[a-z0-9]+)?/g, `/bundles/web.js?v=${buildStamp}`);
writeFileSync('public/index.html', indexHtml);

const appHtml = readFileSync('public/app.html', 'utf8')
  .replace(/\/bundles\/app-auth\.css(\?v=[a-z0-9]+)?/g, `/bundles/app-auth.css?v=${buildStamp}`)
  .replace(/\/bundles\/app-auth\.js(\?v=[a-z0-9]+)?/g, `/bundles/app-auth.js?v=${buildStamp}`);
writeFileSync('public/app.html', appHtml);

console.log('Built DAYORA bundles -> public/bundles/');
