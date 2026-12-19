#!/usr/bin/env node
/**
 * Adds the existing static site to the Vite build output.
 *
 * The repository already ships a working static app (catalog, student,
 * teacher, founder, classroom, profile, ...). Vite owns dist/index.html, so
 * the legacy catalog is published as dist/catalog.html and every copied page
 * is rewritten to point at it. Nothing is deleted or edited in the source
 * tree; only the build output is transformed.
 */
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

const DIRECTORIES = [
  'shared',
  'lessons',
  'roadmaps',
  'data',
  'activities',
  'templates',
  'vendor',
  'prototypes',
  'teacher-guides'
];

// Shared scripts that link to the legacy catalog by file name.
const REWRITE_SCRIPTS = [
  'shared/js/access-rules.js',
  'shared/js/dashboard-shell.js',
  'shared/js/auth-sso.js'
];

const PAGE_RENAMES = { 'index.html': 'catalog.html' };

function rewriteCatalogLinks(text) {
  return text.replace(/index\.html/g, 'catalog.html');
}

async function copyDirectories() {
  for (const name of DIRECTORIES) {
    const from = path.join(ROOT, name);
    if (!existsSync(from)) continue;
    await cp(from, path.join(DIST, name), { recursive: true });
  }
}

async function copyPages() {
  const entries = await readdir(ROOT, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    const source = path.join(ROOT, entry.name);
    const targetName = PAGE_RENAMES[entry.name] || entry.name;
    const html = await readFile(source, 'utf8');
    await writeFile(path.join(DIST, targetName), rewriteCatalogLinks(html));
  }
}

async function promoteLoginPage() {
  // Vite owns dist/index.html for the React app. The public front door is the
  // sign-in page, so keep the app at app.html and publish login.html at the root.
  const builtIndex = path.join(DIST, 'index.html');
  const loginPage = path.join(DIST, 'login.html');
  if (existsSync(builtIndex)) {
    await cp(builtIndex, path.join(DIST, 'app.html'));
  }
  if (existsSync(loginPage)) {
    await cp(loginPage, path.join(DIST, 'index.html'));
  }
}

async function rewriteSharedScripts() {
  for (const rel of REWRITE_SCRIPTS) {
    const file = path.join(DIST, rel);
    if (!existsSync(file)) continue;
    const text = await readFile(file, 'utf8');
    await writeFile(file, rewriteCatalogLinks(text));
  }
}

async function copyRootFiles() {
  for (const name of ['.nojekyll', 'CNAME']) {
    const source = path.join(ROOT, name);
    if (existsSync(source)) await cp(source, path.join(DIST, name));
  }
}

async function main() {
  await mkdir(DIST, { recursive: true });
  await copyDirectories();
  await copyPages();
  await promoteLoginPage();
  await rewriteSharedScripts();
  await copyRootFiles();
  console.log('[copy-legacy] published legacy pages (catalog as catalog.html) and assets into dist/');
}

main().catch((error) => {
  console.error('[copy-legacy] failed:', error.message);
  process.exit(1);
});
