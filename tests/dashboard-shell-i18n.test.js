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

// The menu entries of a page: teacher.html keeps them in teacherShellNav, the others inline in the mount.
function menuBlock(page) {
  const html = read(page);
  if (html.includes('function teacherShellNav(')) {
    const start = html.indexOf('function teacherShellNav(');
    return html.slice(start, html.indexOf('\n    }', start));
  }
  const start = html.indexOf('CosyShell.mount({');
  return html.slice(start, html.indexOf('views:', start));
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
  assert.ok(keys.size >= 35, `expected the full menu vocabulary, found ${keys.size}`);
  for (const lang of LANGS) {
    const missing = [...keys].filter(key => typeof dictionaries[lang][key] !== 'string' || !dictionaries[lang][key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
  }
});

test('every menu item on every page has a translation key, and its English fallback matches en.json', () => {
  for (const page of PAGES) {
    const block = menuBlock(page);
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

test('the sidebar footer holds the account actions and logs out', async () => {
  const dom = new JSDOM('<body><main id="root"></main></body>', { url: 'https://x.test/page.html', runScripts: 'outside-only' });
  const w = dom.window;
  w.scrollTo = () => {};
  let loggedOut = 0;
  w.CosyAuth = { logout: () => { loggedOut += 1; } };
  w.eval(SHELL);
  const root = w.document.getElementById('root');
  w.CosyShell.mount({
    root, role: 'student',
    user: { name: 'Ana', label: 'Student', labelKey: 'shell.role.student', meta: 'ana@example.com' },
    defaultView: 'home',
    footer: [
      { label: 'My profile', key: 'shell.nav.profile', icon: 'user', href: 'profile.html?mode=student' },
      { label: 'Help center', key: 'shell.nav.help', icon: 'help', href: 'https://example.org/help' },
      { label: 'Log out', key: 'common.logout', icon: 'logout', action: 'logout' }
    ],
    nav: [{ id: 'home', label: 'Home', key: 'shell.nav.home', icon: 'home' }],
    views: { home: () => {} }
  });
  await tick();

  assert.equal(root.querySelector('.cosy-shell__user .cosy-shell__meta').textContent, 'ana@example.com');
  const links = [...root.querySelectorAll('.cosy-shell__foot a')];
  assert.deepEqual(links.map(a => a.getAttribute('href')), ['profile.html?mode=student', 'https://example.org/help']);
  assert.equal(links[1].getAttribute('target'), '_blank');
  const button = root.querySelector('.cosy-shell__foot button[data-shell-action="logout"]');
  assert.equal(button.textContent.trim(), 'Log out');
  button.click();
  assert.equal(loggedOut, 1);
});

test('every workspace page keeps one chrome: the shell sidebar carries the account actions', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /footer: \[/, `${page} has a sidebar footer`);
    assert.match(html, /action: 'logout'/, `${page} logs out from the sidebar`);
    assert.match(html, /id="founder-mode-switcher"/, `${page} hosts the founder switcher in the sidebar`);
    assert.ok(!html.includes('data-ecosystem-strip'), `${page} keeps no ecosystem strip`);
    assert.ok(!/class="(manual|founder)-header"/.test(html), `${page} keeps no page header`);
    assert.ok(!html.includes('id="user-info"'), `${page} shows the user in the sidebar only`);
  }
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

test('the teacher menu is translated through the same keys', () => {
  const code = extractFunction(read('teacher.html'), 'teacherShellNav');
  const italian = { 'shell.nav.home': 'Home', 'shell.nav.students': 'I miei studenti', 'shell.nav.lessonCatalog': 'Catalogo delle lezioni', 'shell.nav.founderPortal': 'Portale Fondatore', 'shell.group.account': 'Account' };
  const render = (isFounder, translate) => {
    const dom = new JSDOM('<body><main id="app-root"></main></body>', { runScripts: 'outside-only', url: 'https://cosy.test/teacher.html' });
    const w = dom.window;
    w.eval(SHELL);
    w.eval(`${code}; window.nav = teacherShellNav(${isFounder});`);
    w.CosyShell.mount({ root: w.document.getElementById('app-root'), role: 'teacher', translate, nav: w.nav, defaultView: 'home', views: { home: () => {} } });
    return w.document.querySelector('.cosy-shell__side').innerHTML;
  };

  const translated = render(true, key => italian[key] || key);
  for (const text of ['I miei studenti', 'Catalogo delle lezioni', 'Portale Fondatore']) {
    assert.ok(translated.includes(text), `missing "${text}"`);
  }
  assert.match(translated, /data-i18n="shell\.nav\.students"/);

  const english = render(false, undefined);
  for (const text of ['My students', 'Lesson catalog', 'Help center']) {
    assert.ok(english.includes(text), `missing English "${text}"`);
  }
  assert.ok(!english.includes('Founder portal'), 'founder link only for founders');
  assert.match(english, /id="sidebar-review-count"/, 'the review badge id is kept');
});

test('viewTitles can skip named views, and the page title still follows the view', async () => {
  const dom = new JSDOM('<body><main id="root"></main></body>', { url: 'https://x.test/page.html?view=home', runScripts: 'outside-only' });
  const w = dom.window;
  w.scrollTo = () => {};
  w.eval(SHELL);
  const root = w.document.getElementById('root');
  w.CosyShell.mount({
    root, role: 'teacher', brand: false, viewTitles: { home: false },
    user: { name: 'Damir', label: 'Teacher', labelKey: 'shell.role.teacher' },
    defaultView: 'home',
    nav: [
      { id: 'home', label: 'Home', key: 'shell.nav.home', icon: 'home' },
      { id: 'students', label: 'My students', key: 'shell.nav.students', icon: 'users' }
    ],
    views: {
      home: el => { el.insertAdjacentHTML('beforeend', '<h1>Good afternoon, Damir</h1>'); },
      students: () => {}
    }
  });
  await tick();

  // Home keeps its own headline, so the shell adds none.
  assert.equal(root.querySelectorAll('#cosy-shell-view h1').length, 1);
  assert.equal(root.querySelector('#cosy-shell-view h1').textContent, 'Good afternoon, Damir');
  assert.equal(w.document.title, 'Home | COSY');

  w.CosyShell.go('students');
  await tick();
  const headings = [...root.querySelectorAll('#cosy-shell-view h1')].map(h => h.textContent);
  assert.deepEqual(headings, ['My students']);
  assert.equal(w.document.title, 'My students | COSY');
});
