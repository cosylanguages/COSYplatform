'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');

test('the classroom makes the teacher authoritative by default with ?liveSync=0 as the off switch', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /get\('liveSync'\) !== '0'/);
  assert.match(html, /function canControlSlides/);
  assert.match(html, /return !roomId;/);
  assert.match(html, /if \(!roomId\) return;/);
  assert.match(html, /if \(!canControlSlides\(\)\) return;/);
  assert.match(html, /broadcast && canControlSlides\(\)/);
  assert.match(html, /const locked = !canControlSlides\(\)/);
});

test('student answers reach the teacher live feed', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /type: 'answer-result'/);
  assert.match(html, /case 'answer-result'/);
  assert.match(html, /'answer-result', 'board-op'/);
  assert.match(html, /CosyLiveAnswers\.create/);
  assert.match(html, /classroom-live-answers\.js/);
  assert.match(html, /classroom-live-answers\.css/);
  assert.match(html, /initLiveSyncBadge/);
  assert.match(html, /liveSyncFollowing/);
});

test('the live-answer labels exist in every shipped language', () => {
  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${lang}.json`), 'utf8'));
    for (const key of [
      'classroom.liveAnswersTitle',
      'classroom.liveAnswersEmpty',
      'classroom.liveAnswersCorrect',
      'classroom.liveAnswersWrong',
      'classroom.liveAnswersSlide',
      'classroom.liveAnswersClear',
      'classroom.liveSyncFollowing'
    ]) {
      assert.equal(typeof dictionary[key], 'string', `${lang} has ${key}`);
      assert.ok(dictionary[key].length > 0, `${lang}.${key} is not empty`);
    }
  }
});

test('the live-sync preview uses the real live-answer module', () => {
  const preview = fs.readFileSync(path.join(ROOT, 'prototypes/live-sync-preview.html'), 'utf8');
  assert.match(preview, /CosyLiveAnswers\.create/);
  assert.match(preview, /classroom-live-answers\.js/);
  assert.match(preview, /Following teacher/);
});
