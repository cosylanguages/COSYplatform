#!/usr/bin/env node
/**
 * Copies the platform's shared JSON into public/data/ so the React app can
 * read it from a stable, deployable location. The canonical sources stay in
 * data/, roadmaps/ and lessons/; this script only projects the subset the app
 * needs and never rewrites the originals.
 *
 * Run by `npm run dev` and `npm run build`; safe to run by hand.
 */
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'data');

const SHARED_FILES = [
  'course-plan.json',
  'platform-stats.json',
  'lesson-index.json',
  'english-course-plan.json',
  'course-family-matrix.json'
];

const SAMPLE_COURSES = [
  'general-english-a1',
  'general-french-a1',
  'general-italian-a1',
  'general-russian-a1',
  'general-greek-a1'
];

async function readText(rel) {
  return readFile(path.join(ROOT, rel), 'utf8');
}

/** Extract the JSON array assigned to window.CosyAuth.FULL_MANIFEST. */
function extractManifest(source) {
  const start = source.indexOf('window.CosyAuth.FULL_MANIFEST');
  if (start === -1) throw new Error('FULL_MANIFEST not found in shared/js/auth-guard.js');
  const open = source.indexOf('[', start);
  if (open === -1) throw new Error('FULL_MANIFEST array not found');
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = open; i < source.length; i += 1) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '[') depth += 1;
    else if (ch === ']') {
      depth -= 1;
      if (depth === 0) return JSON.parse(source.slice(open, i + 1));
    }
  }
  throw new Error('FULL_MANIFEST array is unterminated');
}

/** Pull the public Supabase settings out of shared/js/config.js. */
function extractConfig(source) {
  const read = (key) => {
    const match = source.match(new RegExp(`${key}\\s*:\\s*"([^"]+)"`));
    return match ? match[1] : null;
  };
  const url = read('SUPABASE_URL');
  const anonKey = read('SUPABASE_ANON_KEY');
  if (!url || !anonKey) throw new Error('Supabase config not found in shared/js/config.js');
  return { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey };
}

async function collectSamples() {
  const samples = [];
  const lessonsOut = path.join(OUT, 'lessons');
  await mkdir(lessonsOut, { recursive: true });
  for (const course of SAMPLE_COURSES) {
    const dir = path.join(ROOT, 'lessons', course);
    if (!existsSync(dir)) continue;
    const jsonFiles = (await readdir(dir)).filter((name) => name.endsWith('.json')).sort();
    for (const name of jsonFiles.slice(0, 2)) {
      const source = path.join(dir, name);
      let deck;
      try {
        deck = JSON.parse(await readFile(source, 'utf8'));
      } catch {
        continue;
      }
      if (!Array.isArray(deck.slides) || deck.slides.length === 0) continue;
      const target = `${course}__${name}`;
      await copyFile(source, path.join(lessonsOut, target));
      samples.push({
        courseId: course,
        title: deck.title || name.replace(/\.json$/, ''),
        level: deck.level || '',
        language: deck.language || '',
        slides: deck.slides.length,
        file: `data/lessons/${target}`,
        sourcePath: `lessons/${course}/${name}`
      });
    }
  }
  return samples;
}

async function main() {
  await mkdir(OUT, { recursive: true });

  for (const name of SHARED_FILES) {
    await copyFile(path.join(ROOT, 'data', name), path.join(OUT, name));
  }

  const manifest = extractManifest(await readText('shared/js/auth-guard.js'));
  await writeFile(path.join(OUT, 'course-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  const config = extractConfig(await readText('shared/js/config.js'));
  await writeFile(path.join(OUT, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);

  // The master tokens import their fonts with a cache-busting query that a
  // bundler cannot resolve; the app imports fonts.css itself, so project the
  // tokens without that one line.
  const tokens = await readText('shared/css/tokens.css');
  await writeFile(
    path.join(ROOT, 'web', 'src', 'tokens.generated.css'),
    `/* Generated from shared/css/tokens.css by scripts/sync-public-data.mjs. */\n${tokens.replace(/@import\s+url\(["']fonts\.css[^"')]*["']\);\s*/g, '')}`
  );

  const samples = await collectSamples();
  await writeFile(
    path.join(OUT, 'sample-lessons.json'),
    `${JSON.stringify({ note: 'A few real decks copied from lessons/ for the React lesson viewer.', lessons: samples }, null, 2)}\n`
  );

  console.log(`[sync-public-data] wrote ${SHARED_FILES.length} datasets, ${manifest.length} manifest entries, ${samples.length} sample lessons to public/data/`);
}

main().catch((error) => {
  console.error('[sync-public-data] failed:', error.message);
  process.exit(1);
});
