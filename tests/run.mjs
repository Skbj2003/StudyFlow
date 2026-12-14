import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studyflow-tests-'));
const testFiles = fs
  .readdirSync(path.join(root, 'tests'))
  .filter((f) => f.endsWith('.test.ts'))
  .sort();

let failed = 0;
for (const file of testFiles) {
  const outfile = path.join(outDir, file.replace(/\.ts$/, '.cjs'));
  await build({
    entryPoints: [path.join(root, 'tests', file)],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    outfile,
    external: ['sql.js', '@tauri-apps/*'],
    alias: { '@': path.join(root, 'src') },
    logLevel: 'error',
  });
  console.log(`\n▶ ${file}`);
  const res = spawnSync(process.execPath, [outfile], {
    stdio: 'inherit',
    cwd: root,
    env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') },
  });
  if (res.status !== 0) failed += 1;
}

fs.rmSync(outDir, { recursive: true, force: true });
if (failed > 0) {
  console.error(`\n${failed} test file(s) failed.`);
  process.exit(1);
}
console.log(`\nAll ${testFiles.length} test files passed.`);
