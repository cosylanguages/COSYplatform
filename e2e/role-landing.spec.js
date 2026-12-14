'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function signIn(page, mock, email, url = '/login.html') {
  await mock.install(page);
  await page.goto(url);
  await page.fill('#email', email);
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
}

test('a plain sign-in lands each role on its own workspace', async ({ browser }) => {
  for (const [email, target] of [
    ['student@cosy.test', /\/student\.html$/],
    ['teacher@cosy.test', /\/teacher\.html$/],
    ['founder@cosy.test', /\/founder\.html$/]
  ]) {
    const mock = new SupabaseMock();
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page, mock, email);
    await page.waitForURL(target);
    await context.close();
  }
});

test('a deep link still wins over the role workspace', async ({ browser }) => {
  const mock = new SupabaseMock();
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, mock, 'student@cosy.test', '/login.html?redirect=student.html%3Fcourse%3Den-a1');
  await page.waitForURL(/\/student\.html\?course=en-a1/);
  await context.close();
});
