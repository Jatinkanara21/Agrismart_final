// Builds the static demo for GitHub Pages:
//   1. vite build with VITE_DEMO_MODE=true (set by the npm script)
//   2. copies index.html to 404.html so deep links such as
//      /Agrismart_final/dashboard still load the single-page app
//   3. adds .nojekyll so GitHub Pages serves every file as-is
import { execSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist', 'public');

execSync('pnpm exec vite build --config vite.config.ts', {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, VITE_DEMO_MODE: 'true' },
});

copyFileSync(path.join(out, 'index.html'), path.join(out, '404.html'));
writeFileSync(path.join(out, '.nojekyll'), '');
console.log('GitHub Pages build ready in', out);
