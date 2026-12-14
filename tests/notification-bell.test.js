'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const SHELL = fs.readFileSync(path.join(__dirname, '..', 'shared', 'js', 'dashboard-shell.js'), 'utf8');

function mount({ notifications, translate, nav, views } = {}) {
  const dom = new JSDOM('<body><main id="app-root"></main></body>', {
    runScripts: 'outside-only',
    url: 'https://cosy.test/teacher.html?view=home'
  });
  const w = dom.window;
  w.eval(SHELL);
  w.CosyShell.mount({
    root: w.document.getElementById('app-root'),
    role: 'teacher',
    user: { name: 'Damir', label: 'Teacher' },
    notifications,
    translate,
    defaultView: 'home',
    nav: nav || [{ id: 'home', label: 'Home' }],
    views: views || {
      home: el => { el.innerHTML = '<p>home view</p>'; },
      review: el => { el.innerHTML = '<p>review view</p>'; }
    }
  });
  return w;
}

test('a page without notifications keeps the plain brand and no bell', () => {
  const w = mount();
  assert.equal(w.document.querySelector('#cosy-shell-bell'), null);
  assert.ok(w.document.querySelector('.cosy-shell__brand'), 'brand stays');
});

test('the bell counts the items and lists each one', () => {
  const w = mount({
    notifications: {
      items: [
        { title: '3 submissions to review', meta: 'Work to review', view: 'review', tone: 'amber' },
        { title: 'Next lesson Monday 09:00', meta: 'Schedule', view: 'home' }
      ]
    }
  });
  const count = w.document.getElementById('cosy-shell-bell-count');
  assert.equal(count.textContent, '2');
  assert.equal(count.hidden, false);

  const panel = w.document.getElementById('cosy-shell-bell-panel');
  assert.equal(panel.hidden, true, 'closed until asked');
  const items = panel.querySelectorAll('.cosy-shell__bell-item');
  assert.equal(items.length, 2);
  assert.match(items[0].textContent, /3 submissions to review/);
  assert.match(items[0].textContent, /Work to review/);
  assert.ok(items[0].classList.contains('is-amber'));
  assert.equal(items[0].getAttribute('data-bell-view'), 'review');
  assert.equal(items[0].getAttribute('href'), '?view=review');
});

test('the bell opens, closes on Escape, and an item swaps the view', () => {
  const w = mount({ notifications: { items: [{ title: '1 submission to review', view: 'review' }] } });
  const bell = w.document.getElementById('cosy-shell-bell');
  const panel = w.document.getElementById('cosy-shell-bell-panel');

  bell.click();
  assert.equal(panel.hidden, false);
  assert.equal(bell.getAttribute('aria-expanded'), 'true');

  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(panel.hidden, true);
  assert.equal(bell.getAttribute('aria-expanded'), 'false');

  bell.click();
  panel.querySelector('.cosy-shell__bell-item').click();
  assert.equal(panel.hidden, true, 'picking an item closes the panel');
  assert.match(w.document.getElementById('cosy-shell-view').textContent, /review view/);
  assert.match(w.location.search, /view=review/);
});

test('a click outside the panel closes it', () => {
  const w = mount({ notifications: { items: [{ title: 'One', view: 'home' }] } });
  const bell = w.document.getElementById('cosy-shell-bell');
  const panel = w.document.getElementById('cosy-shell-bell-panel');
  bell.click();
  assert.equal(panel.hidden, false);
  w.document.body.click();
  assert.equal(panel.hidden, true);
});

test('setNotifications replaces the list, and an empty list shows the empty state', () => {
  const w = mount({ notifications: { items: [] } });
  const count = w.document.getElementById('cosy-shell-bell-count');
  assert.equal(count.hidden, true);
  assert.match(w.document.getElementById('cosy-shell-bell-list').textContent, /Nothing needs you right now/);

  w.CosyShell.setNotifications([{ title: '2 students have gone quiet', count: 2, view: 'review' }]);
  assert.equal(count.textContent, '2', 'an item standing for two things counts twice');
  assert.equal(count.hidden, false);

  w.CosyShell.setNotifications([]);
  assert.equal(count.hidden, true);
  assert.match(w.document.getElementById('cosy-shell-bell-list').textContent, /Nothing needs you right now/);
});

test('item text is escaped and an unknown view falls back to a plain link', () => {
  const w = mount({
    notifications: { items: [{ title: '<img src=x onerror=alert(1)>', meta: '"quoted"', view: 'missing' }] }
  });
  const item = w.document.querySelector('.cosy-shell__bell-item');
  assert.equal(item.querySelector('img'), null);
  assert.match(item.textContent, /<img src=x onerror=alert\(1\)>/);
  assert.equal(item.getAttribute('data-bell-view'), null);
  assert.equal(item.getAttribute('href'), '#');
});

test('the bell labels come from the translator', () => {
  const italian = {
    'shell.bell.label': 'Notifiche',
    'shell.bell.title': 'In attesa di te',
    'shell.bell.empty': 'Niente richiede la tua attenzione adesso.'
  };
  const w = mount({
    notifications: { items: [] },
    translate: key => italian[key] || key
  });
  assert.equal(w.document.getElementById('cosy-shell-bell').getAttribute('aria-label'), 'Notifiche');
  assert.equal(w.document.querySelector('.cosy-shell__bell-head').textContent, 'In attesa di te');
  assert.equal(w.document.querySelector('.cosy-shell__bell-empty').textContent, 'Niente richiede la tua attenzione adesso.');
  assert.equal(w.document.querySelector('.cosy-shell__bell-head').getAttribute('data-i18n'), 'shell.bell.title');
});

test('a hint item is listed but never counted', () => {
  const w = mount({
    notifications: { items: [{ title: 'See what needs you', href: 'teacher.html?view=home', hint: true }] }
  });
  assert.equal(w.document.getElementById('cosy-shell-bell-count').hidden, true);
  assert.equal(w.document.querySelectorAll('.cosy-shell__bell-item').length, 1);
  assert.equal(w.document.querySelector('.cosy-shell__bell-empty'), null);
});

test('a page that only has one view keeps bell items as plain links', () => {
  const w = mount({
    notifications: { items: [{ title: '3 submissions to review', view: 'review', href: 'teacher.html?view=review' }] },
    views: { home: el => { el.innerHTML = '<p>catalog</p>'; } }
  });
  const item = w.document.querySelector('.cosy-shell__bell-item');
  assert.equal(item.getAttribute('href'), 'teacher.html?view=review');
  assert.equal(item.getAttribute('data-bell-view'), null);
});
