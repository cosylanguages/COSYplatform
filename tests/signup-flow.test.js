'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const signupHtml = fs.readFileSync(path.join(ROOT, 'signup.html'), 'utf8');

const FORM = `
  <form id="signup-form">
    <input type="email" id="email">
    <input type="password" id="password">
    <input type="password" id="password-confirm">
    <button type="submit" id="submit-btn">Create account</button>
  </form>
  <div id="error-banner"></div>
  <div id="notice-banner"></div>
`;

function pageScript() {
  const blocks = [...signupHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map(match => match[1]);
  const script = blocks.find(code => code.includes('signup-form'));
  assert.ok(script, 'signup.html should carry its own inline script');
  return script;
}

// The page talks to Supabase and to the i18n bundle; both are replaced here so
// the test exercises the page's own validation and error mapping.
async function mountPage(signUpImpl) {
  // jsdom refuses to navigate and reports it here; the report is the only
  // observable signal that the page asked the browser to leave.
  const navigations = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => {
    if (/navigation/i.test(error.message)) navigations.push(error.message);
  });
  const dom = new JSDOM(`<!doctype html><html><body>${FORM}</body></html>`, {
    url: 'https://cosylanguages.github.io/COSYplatform/signup.html',
    runScripts: 'outside-only',
    virtualConsole
  });
  const { window } = dom;
  window.CosyLangSwitcher = { mount() {} };
  // A marker keeps the page's own "translation missing" fallback from firing,
  // so an assertion on the marker proves which key the page chose.
  window.CosyI18n = {
    ready: Promise.resolve(),
    t: (key, params) => (params ? `T:${key}[${params.email || ''}]` : `T:${key}`)
  };
  window.CosyAuth = {
    getSupabaseClient: () => ({
      auth: {
        getSession: async () => ({ data: { session: null } }),
        signUp: signUpImpl
      }
    })
  };
  window.eval(pageScript());
  await new Promise(resolve => setImmediate(resolve));
  return { window, navigations };
}

function fill(window, values) {
  window.document.getElementById('email').value = values.email || 'ana@example.com';
  window.document.getElementById('password').value = values.password || 'longenough';
  window.document.getElementById('password-confirm').value = values.confirm || 'longenough';
}

function submit(window) {
  const form = window.document.getElementById('signup-form');
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

const tick = () => new Promise(resolve => setImmediate(resolve));

test('the sign-in page offers account creation and no longer says accounts are admin-only', () => {
  const login = fs.readFileSync(path.join(ROOT, 'login.html'), 'utf8');
  assert.ok(login.includes('<a href="signup.html" data-i18n="login.createAccount">'));
  assert.ok(signupHtml.includes("window.location.replace('student.html')"), 'a confirmed sign-up lands in the workspace');
  assert.ok(!login.includes('Account creation is managed by platform administration.'));
  const english = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n/en.json'), 'utf8'));
  assert.equal(english['login.footerNote'], 'Teacher and founder accounts are created by the founder.');
});

test('a visitor can reach sign-up from the catalog and a roadmap', () => {
  const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const links = [...index.matchAll(/href="signup\.html"/g)];
  assert.equal(links.length, 2, 'catalog header and roadmap header both link to sign-up');
});

test('sign-up refuses a short password before it reaches Supabase', async () => {
  let called = false;
  const { window, navigations } = await mountPage(async () => { called = true; return { data: {} }; });
  fill(window, { password: 'short', confirm: 'short' });
  submit(window);
  await tick();

  assert.equal(called, false);
  assert.deepEqual(navigations, []);
  const banner = window.document.getElementById('error-banner');
  assert.equal(banner.style.display, 'block');
  assert.equal(banner.textContent, 'T:signup.errShort');
});

test('sign-up refuses two different passwords', async () => {
  let called = false;
  const { window, navigations } = await mountPage(async () => { called = true; return { data: {} }; });
  fill(window, { password: 'longenough', confirm: 'longenough2' });
  submit(window);
  await tick();

  assert.equal(called, false);
  assert.deepEqual(navigations, []);
  assert.equal(window.document.getElementById('error-banner').textContent, 'T:signup.errMismatch');
});

test('a confirmed account is sent to the workspace', async () => {
  let payload = null;
  const { window, navigations } = await mountPage(async (input) => {
    payload = input;
    return { data: { session: { access_token: 'token' } }, error: null };
  });
  fill(window, {});
  submit(window);
  await tick();

  assert.equal(payload.email, 'ana@example.com');
  assert.equal(payload.password, 'longenough');
  assert.equal(payload.options.emailRedirectTo, 'https://cosylanguages.github.io/COSYplatform/student.html');
  assert.equal(navigations.length, 1, 'a session sends the new student straight to the workspace');
});

test('an account waiting for email confirmation hides the form and names the address', async () => {
  const { window, navigations } = await mountPage(async () => ({ data: { session: null, user: { id: 'u1' } }, error: null }));
  fill(window, { email: 'ana@example.com' });
  submit(window);
  await tick();

  assert.deepEqual(navigations, []);
  assert.equal(window.document.getElementById('signup-form').style.display, 'none');
  const notice = window.document.getElementById('notice-banner');
  assert.equal(notice.style.display, 'block');
  assert.equal(notice.textContent, 'T:signup.checkEmail[ana@example.com]');
});

test('a closed project and a taken email each get their own message', async () => {
  const closed = (await mountPage(async () => ({ data: {}, error: { message: 'Signups not allowed for this instance' } }))).window;
  fill(closed, {});
  submit(closed);
  await tick();
  assert.equal(closed.document.getElementById('error-banner').textContent, 'T:signup.errClosed');

  const taken = (await mountPage(async () => ({ data: {}, error: { message: 'User already registered' } }))).window;
  fill(taken, {});
  submit(taken);
  await tick();
  assert.equal(taken.document.getElementById('error-banner').textContent, 'T:signup.errExists');
});
