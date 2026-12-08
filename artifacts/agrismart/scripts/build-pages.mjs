// Builds the static frontend bundle (including 404.html SPA fallback and .nojekyll for GitHub Pages):
import { execSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist', 'public');

execSync('pnpm exec vite build --config vite.config.ts', {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env },
});

copyFileSync(path.join(out, 'index.html'), path.join(out, '404.html'));
writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Static production build ready in', out);
