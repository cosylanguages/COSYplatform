#!/usr/bin/env node
/**
 * Fails when public/data/ (and web/src/tokens.generated.css) no longer matches
 * the projection built from data/, shared/js and lessons/.
 *
 * The projection is a build artefact. Committing it is fine; committing a stale
 * copy is not, because the React app reads it and nothing else would notice.
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectOutputs } from './sync-public-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LESSONS_OUT = path.join(ROOT, 'public', 'data', 'lessons');

// Hand-authored, not projected: the sample for the <lesson> authoring format.
const AUTHORED = new Set(['demo-en-b1.xml']);

async function main() {
  const { files } = await projectOutputs();
  const problems = [];
  const owned = new Set();

  for (const file of files) {
    const rel = path.relative(ROOT, file.path);
    owned.add(path.resolve(file.path));
    if (!existsSync(file.path)) {
      problems.push(`missing  ${rel}`);
      continue;
    }
    const current = await readFile(file.path);
    if (!current.equals(file.bytes)) {
      problems.push(`stale    ${rel} (disk ${current.length} B, projection ${file.bytes.length} B)`);
    }
  }

  if (existsSync(LESSONS_OUT)) {
    for (const name of await readdir(LESSONS_OUT)) {
      if (AUTHORED.has(name)) continue;
      const full = path.resolve(LESSONS_OUT, name);
      if (!owned.has(full)) problems.push(`orphan   ${path.relative(ROOT, full)}`);
    }
  }

  if (problems.length === 0) {
    console.log(`[check-public-data] ${files.length} projected files match their sources.`);
    return;
  }

  console.error('[check-public-data] public/data is out of date:');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('Run `node scripts/sync-public-data.mjs` and commit the result.');
  process.exitCode = 1;
}

main().catch((error) => {
  console.error('[check-public-data] failed:', error.message);
  process.exit(1);
});
