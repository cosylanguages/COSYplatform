'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

function loadPanel() {
  const dom = new JSDOM('<!doctype html><html><body><div id="mount"></div></body></html>', {
    url: 'https://cosylanguages.test/prototypes/live-sync-preview.html'
  });
  global.window = dom.window;
  global.document = dom.window.document;
  delete require.cache[require.resolve('../shared/js/classroom-live-answers.js')];
  require(path.join(__dirname, '../shared/js/classroom-live-answers.js'));
  return { dom, panel: dom.window.CosyLiveAnswers };
}

test('a student answer appears with the learner, value, slide and correctness', () => {
  const { dom, panel } = loadPanel();
  const instance = panel.create({ mount: document.getElementById('mount') });

  instance.apply({ id: 'blank-1', value: 'am', correct: true, slide: 2, studentId: 'p1', studentName: 'Mina' });
  assert.equal(instance.element.dataset.count, '1');
  assert.match(instance.element.textContent, /Mina/);
  assert.match(instance.element.textContent, /am/);
  assert.match(instance.element.textContent, /Correct/);
  assert.match(instance.element.textContent, /Slide 2/);
  assert.ok(instance.element.querySelector('.cosy-live-answers__row.is-correct'));

  instance.apply({ id: 'blank-1', value: 'is', correct: false, slide: 2, studentId: 'p1', studentName: 'Mina' });
  assert.equal(instance.element.dataset.count, '1', 'the same learner and exercise replace the row');
  assert.match(instance.element.textContent, /is/);
  assert.match(instance.element.textContent, /Try again/);
  assert.ok(instance.element.querySelector('.cosy-live-answers__row.is-wrong'));

  instance.apply({ id: 'blank-1', value: 'are', correct: true, slide: 2, studentId: 'p2', studentName: 'Luca' });
  assert.equal(instance.element.dataset.count, '2', 'a second learner gets a second row');

  instance.apply({ id: 'blank-2', value: 'at home', correct: null, slide: 2, studentId: 'p3', studentName: 'Sara' });
  assert.equal(instance.element.dataset.count, '3');
  assert.match(instance.element.textContent, /Answered/);

  instance.clear();
  assert.equal(instance.element.dataset.count, '0');
  assert.match(instance.element.textContent, /Student answers appear here/);

  instance.destroy();
  dom.window.close();
});

test('the panel starts collapsed and expands on the first answer', () => {
  const { dom, panel } = loadPanel();
  const instance = panel.create({ mount: document.getElementById('mount'), collapsed: true });
  assert.ok(instance.element.classList.contains('is-collapsed'));
  instance.apply({ id: 'q1', value: 'b', correct: true, slide: 1, studentId: 'p1', studentName: 'Mina' });
  assert.equal(instance.element.classList.contains('is-collapsed'), false);
  instance.destroy();
  dom.window.close();
});
