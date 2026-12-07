import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';

/**
 * Build-time settings (all optional):
 *   PORT                 dev/preview server port            (default 5173)
 *   BASE_PATH            public base path of the site       (default "/")
 *                        e.g. "/Agrismart_final/" for GitHub Pages
 *   VITE_DEMO_MODE=true  build the static, backend-free demo (used for
 *                        GitHub Pages). Swaps Clerk + the Express API for a
 *                        browser-only sign-in and localStorage data store.
 */
const port = Number(process.env.PORT ?? 5173);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${process.env.PORT}"`);
}

const rawBase = process.env.BASE_PATH ?? '/';
const basePath = `/${rawBase.replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');

const isDemo = process.env.VITE_DEMO_MODE === 'true';
const src = path.resolve(import.meta.dirname, 'src');

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss({ optimize: false }),
    ...(process.env.NODE_ENV !== 'production' ? [runtimeErrorOverlay()] : []),
    ...(process.env.NODE_ENV !== 'production' &&
    process.env.REPL_ID !== undefined
      ? [
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, '..'),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: [
      // Auth implementation is chosen at build time. Only one of the two is
      // ever bundled, so the demo build contains no Clerk code and the
      // production build contains no demo data.
      {
        find: '@/auth/identity',
        replacement: path.resolve(
          src,
          isDemo ? 'auth/identity.demo.tsx' : 'auth/identity.clerk.tsx',
        ),
      },
      {
        find: '@/auth/root',
        replacement: path.resolve(
          src,
          isDemo ? 'auth/root.demo.tsx' : 'auth/root.clerk.tsx',
        ),
      },
      { find: '@/', replacement: `${src}/` },
      {
        find: '@assets',
        replacement: path.resolve(import.meta.dirname, '..', '..', 'attached_assets'),
      },
    ],
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
