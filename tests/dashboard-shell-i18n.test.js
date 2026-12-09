'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['en', 'fr', 'it', 'el', 'ru'];
const dictionaries = Object.fromEntries(LANGS.map(lang => [lang, JSON.parse(read(`shared/i18n/${lang}.json`))]));
const PAGES = ['teacher.html', 'student.html', 'founder.html'];
const SHELL = read('shared/js/dashboard-shell.js');

// The CosyShell.mount({ ... }) block of a page, up to its views.
function mountBlock(page) {
  const html = read(page);
  const start = html.indexOf('CosyShell.mount({');
  return html.slice(start, html.indexOf('views: Object.fromEntries', start));
}

function usedShellKeys() {
  const sources = [SHELL, ...PAGES.map(read)];
  const keys = new Set();
  for (const source of sources) {
    for (const match of source.matchAll(/'(shell\.[A-Za-z]+(?:\.[A-Za-z]+)*)'/g)) keys.add(match[1]);
  }
  return keys;
}

test('every translation key the sidebars use exists in all five languages', () => {
  const keys = usedShellKeys();
  assert.ok(keys.size >= 40, `expected the full menu vocabulary, found ${keys.size}`);
  for (const lang of LANGS) {
    const missing = [...keys].filter(key => typeof dictionaries[lang][key] !== 'string' || !dictionaries[lang][key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
  }
});

test('every menu item on every page has a translation key, and its English fallback matches en.json', () => {
  for (const page of PAGES) {
    const block = mountBlock(page);
    const items = [...block.matchAll(/\{ (id|group): '([^']+)'[^}]*\}/g)];
    assert.ok(items.length >= 7, `${page}: found ${items.length} menu entries`);
    for (const [entry] of items) {
      const key = (entry.match(/key: '(shell\.[A-Za-z.]+)'/) || [])[1];
      assert.ok(key, `${page}: menu entry without a key: ${entry}`);
      const label = (entry.match(/(?:label|group): '([^']+)'/) || [])[1];
      assert.equal(dictionaries.en[key], label, `${page}: fallback "${label}" differs from en.json ${key}`);
    }
  }
});

test('translations really are translated, and "lessons" never collide with "courses"', () => {
  // Names that stay the same on purpose.
  const same = new Set(['shell.nav.studio', 'shell.nav.home', 'shell.group.account', 'shell.aria.sections']);
  for (const lang of LANGS.filter(l => l !== 'en')) {
    for (const key of usedShellKeys()) {
      if (same.has(key)) continue;
      assert.notEqual(dictionaries[lang][key], dictionaries.en[key], `${lang}: ${key} is still English`);
    }
    assert.notEqual(dictionaries[lang]['shell.nav.lessons'], dictionaries[lang]['shell.nav.courses'], `${lang}: My lessons and My courses must differ`);
  }
});

test('menu labels stay short enough for a 260px sidebar', () => {
  for (const lang of LANGS) {
    for (const [key, value] of Object.entries(dictionaries[lang])) {
      if (key.startsWith('shell.nav.') || key.startsWith('shell.group.')) {
        assert.ok(value.length <= 40, `${lang} ${key} is ${value.length} characters: ${value}`);
      }
    }
  }
});

function mountShell({ translate, withI18n = false, url = 'https://x.test/page.html?view=home' } = {}) {
  const dom = new JSDOM('<body><main id="root"></main></body>', { url, runScripts: 'outside-only' });
  const w = dom.window;
  w.scrollTo = () => {};
  if (withI18n) w.CosyI18n = { t: key => (key === 'shell.nav.home' ? 'Accueil' : key) };
  w.eval(SHELL);
  const root = w.document.getElementById('root');
  w.CosyShell.mount({
    root, role: 'teacher', brand: false, viewTitles: true, translate,
    user: { name: 'Damir', label: 'Teacher', labelKey: 'shell.role.teacher' },
    defaultView: 'home',
    nav: [
      { id: 'home', label: 'Home', key: 'shell.nav.home', icon: 'home' },
      { id: 'students', label: 'My students', key: 'shell.nav.students', icon: 'users' },
      { group: 'Extras', key: 'shell.group.extras' },
      { id: 'help', label: 'Help center', key: 'shell.nav.help', icon: 'help', href: 'https://example.org/' }
    ],
    views: { home: el => { el.insertAdjacentHTML('beforeend', '<p>x</p>'); }, students: () => {} }
  });
  return { w, root };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 10));

test('the shell shows translated labels, tags them for applyDom, and translates the page title and role', async () => {
  const french = { 'shell.nav.home': 'Accueil', 'shell.nav.students': 'Mes élèves', 'shell.group.extras': 'Plus', 'shell.nav.help': 'Centre d’aide', 'shell.role.teacher': 'Professeur', 'shell.aria.workspace': 'Navigation de l’espace de travail', 'shell.aria.sections': 'Sections' };
  const { w, root } = mountShell({ translate: key => french[key] || key });
  await tick();
  const labels = [...root.querySelectorAll('.cosy-shell__nav a > span[data-i18n]')].map(span => span.textContent);
  assert.deepEqual(labels, ['Accueil', 'Mes élèves', 'Centre d’aide']);
  assert.equal(root.querySelector('.cosy-shell__nav h6').textContent, 'Plus');
  assert.equal(root.querySelector('.cosy-shell__nav a[data-view="students"] span').getAttribute('data-i18n'), 'shell.nav.students');
  assert.equal(root.querySelector('.cosy-shell__user small').textContent, 'Professeur');
  assert.equal(root.querySelector('.cosy-shell__side').getAttribute('aria-label'), 'Navigation de l’espace de travail');
  assert.equal(root.querySelector('.cosy-shell__title').textContent, 'Accueil');
  assert.equal(w.document.title, 'Accueil | COSY');
});

test('a key the translator does not know, a throwing translator, or no translator all fall back to English', async () => {
  const unknown = mountShell({ translate: key => key });
  await tick();
  assert.deepEqual([...unknown.root.querySelectorAll('.cosy-shell__nav a > span[data-i18n]')].map(s => s.textContent), ['Home', 'My students', 'Help center']);
  assert.equal(unknown.root.querySelector('.cosy-shell__nav h6').textContent, 'Extras');

  const broken = mountShell({ translate: () => { throw new Error('dictionary not ready'); } });
  await tick();
  assert.equal(broken.root.querySelector('.cosy-shell__nav a[data-view="home"] span').textContent, 'Home');

  const plain = mountShell({});
  await tick();
  assert.equal(plain.root.querySelector('.cosy-shell__nav a[data-view="home"] span').textContent, 'Home');
  assert.equal(plain.root.querySelector('.cosy-shell__user small').textContent, 'Teacher');
});

test('without a translate option the shell uses CosyI18n.t when the page loads it', async () => {
  const { root } = mountShell({ withI18n: true });
  await tick();
  assert.equal(root.querySelector('.cosy-shell__nav a[data-view="home"] span').textContent, 'Accueil');
  assert.equal(root.querySelector('.cosy-shell__nav a[data-view="students"] span').textContent, 'My students', 'untranslated keys stay English');
});

test('labels are escaped even when a translation contains markup', async () => {
  const { root } = mountShell({ translate: key => (key === 'shell.nav.home' ? '<img src=x onerror=alert(1)>' : key) });
  await tick();
  assert.equal(root.querySelector('.cosy-shell__nav img'), null);
  assert.match(root.querySelector('.cosy-shell__nav a[data-view="home"] span').textContent, /<img/);
});

// Pull a top-level function out of teacher.html so the real code runs.
function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} not found`);
  // The body starts after the parameter list, which may itself contain braces (destructuring).
  const body = source.slice(start).search(/\)\s*\{/);
  let depth = 0;
  for (let i = source.indexOf('{', start + body); i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`${name} is not balanced`);
}

test('the teacher catalog page sidebar is translated through the same keys', () => {
  const html = read('teacher.html');
  const code = ['escapeHtml', 'sidebarText', 'sidebarRaw', 'renderTeacherSidebar'].map(name => extractFunction(html, name)).join('\n');
  const render = (CosyI18n, args) => {
    const w = new JSDOM('<body></body>', { runScripts: 'outside-only' }).window;
    if (CosyI18n) w.CosyI18n = CosyI18n;
    w.eval(`${code}; window.out = renderTeacherSidebar(${JSON.stringify(args)});`);
    return w.out;
  };
  const italian = { 'shell.nav.home': 'Home', 'shell.nav.students': 'I miei studenti', 'shell.nav.lessonCatalog': 'Catalogo delle lezioni', 'shell.nav.founderPortal': 'Portale Fondatore', 'shell.group.account': 'Account', 'shell.role.founderView': 'Vista fondatore', 'shell.brand.teacherSpace': 'Spazio insegnante', 'shell.foot.teacherPrivate': 'Spazio insegnante privato' };
  const translated = render({ t: key => italian[key] || key }, { active: 'catalog', teacherName: 'Damir', isFounder: true });
  for (const text of ['I miei studenti', 'Catalogo delle lezioni', 'Portale Fondatore', 'Vista fondatore', 'Spazio insegnante', 'Spazio insegnante privato']) {
    assert.ok(translated.includes(text), `missing "${text}"`);
  }
  assert.match(translated, /data-i18n="shell\.nav\.students"/);

  const english = render(null, { active: 'catalog', teacherName: 'Damir', isFounder: false });
  for (const text of ['My students', 'Lesson catalog', 'Help center', 'Teacher space', 'Private teacher workspace']) {
    assert.ok(english.includes(text), `missing English "${text}"`);
  }
  assert.ok(!english.includes('Founder portal'), 'founder link only for founders');
  assert.match(english, /id="sidebar-review-count"/, 'the review badge id is kept');
});
