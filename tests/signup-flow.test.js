'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('self-service sign-up is closed and the founder creates accounts', () => {
  const signup = read('signup.html');
  assert.ok(signup.includes('Accounts are created by the founder'));
  assert.ok(!signup.includes('signup-form'));
  assert.ok(!signup.includes('auth.signUp'));
  assert.ok(!signup.includes('type="password"'));
  assert.ok(signup.includes('href="login.html"'));
});

test('the login page has no create-account door', () => {
  const login = read('login.html');
  assert.ok(!login.includes('signup.html'));
  assert.ok(!login.includes('login.createAccount'));
  assert.ok(login.includes('login.footerNote'));
});

test('the public catalog and React app do not expose courses without a session', () => {
  const rules = read('shared/js/access-rules.js');
  assert.ok(rules.includes("if (!authenticated)"));
  assert.ok(rules.includes("target: 'login.html', needsLogin: true"));
  const app = read('web/src/App.jsx');
  assert.ok(app.includes('function RequireAuth'));
  assert.ok(app.includes('login.html?redirect='));
});

test('the built front door is the sign-in page, not the React catalog', () => {
  const copy = read('scripts/copy-legacy.mjs');
  assert.ok(copy.includes('promoteLoginPage'));
  assert.ok(copy.includes("cp(loginPage, path.join(DIST, 'index.html'))"));
  assert.ok(copy.includes("cp(builtIndex, path.join(DIST, 'app.html'))"));
});
