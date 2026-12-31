import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import { GUIDES } from '../src/content/guides.js';

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(clientDir, 'dist');
const ssrOutDir = path.join(clientDir, 'dist-server');
const shellPath = path.join(distDir, '.prerender-shell.html');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('[prerender] client/dist/index.html not found. Run `vite build` first.');
  process.exit(1);
}

// Keep the empty shell for the server to use on 404/item templates.
const shell = fs.readFileSync(indexPath, 'utf8');
fs.writeFileSync(shellPath, shell);

const STATIC_ROUTES = [
  '/',
  '/explore',
  '/guides',
  ...GUIDES.map((guide) => `/guides/${guide.slug}`),
  '/about',
  '/safety',
  '/help',
  '/contact',
  '/terms',
  '/privacy',
  '/cookies',
];

// Bundle the SSR entry with Rollup so CJS dependencies (React Router) are
// resolved correctly, then render each public route to real HTML.
await build({
  root: clientDir,
  configFile: path.join(clientDir, 'vite.config.js'),
  logLevel: 'error',
  ssr: { noExternal: ['react-router-dom', 'react-router'] },
  build: {
    ssr: 'src/entry-server.jsx',
    outDir: ssrOutDir,
    emptyOutDir: true,
    rollupOptions: { output: { format: 'es' } },
  },
});

try {
  const mod = await import(pathToFileURL(path.join(ssrOutDir, 'entry-server.js')).href);
  const render = mod.render || mod.default?.render;
  if (typeof render !== 'function') {
    throw new Error('SSR bundle did not export a render function.');
  }

  for (const route of STATIC_ROUTES) {
    const body = render(route);
    const html = shell.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
    if (route === '/') {
      fs.writeFileSync(indexPath, html);
    } else {
      const dir = path.join(distDir, route.slice(1));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html);
    }
    console.log(`[prerender] ${route} (${html.length} bytes)`);
  }
} finally {
  fs.rmSync(ssrOutDir, { recursive: true, force: true });
}
