// Runs after `tsc -p backend/tsconfig.json`.
// 1. The repo root is "type": "module", but the API compiles to CommonJS, so mark dist as CommonJS.
// 2. Copy non-TypeScript runtime files (the Python maths pipeline) next to the compiled code.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backend = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(backend, 'dist');

writeFileSync(join(dist, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2) + '\n');

const assets = ['src/math/pipeline.py'];
for (const rel of assets) {
  const to = join(dist, 'backend', rel);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(join(backend, rel), to);
}
console.log(`postbuild: dist marked CommonJS, copied ${assets.length} asset(s)`);
