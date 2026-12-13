'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

function loadTimer() {
  const dom = new JSDOM('<!doctype html><html><body><div id="mount"></div></body></html>', {
    url: 'https://cosylanguages.test/classroom.html'
  });
  global.window = dom.window;
  global.document = dom.window.document;
  delete require.cache[require.resolve('../shared/js/classroom-breakout-timer.js')];
  require(path.join(__dirname, '../shared/js/classroom-breakout-timer.js'));
  return { dom, timer: dom.window.CosyBreakoutTimer };
}

test('a running snapshot shows the countdown and the five-minute warning', () => {
  const { dom, timer } = loadTimer();
  const card = timer.create({ mount: document.getElementById('mount') });
  card.applyRemote({ durationSeconds: 300, remainingSeconds: 300, phase: 'running' });

  assert.equal(card.element.hidden, false);
  assert.equal(card.element.dataset.timerPhase, 'running');
  assert.match(card.element.querySelector('[data-timer-time]').textContent, /05:00/);
  assert.equal(card.element.querySelector('[data-timer-warning]').textContent, '5 minutes left');

  card.applyRemote({ durationSeconds: 300, remainingSeconds: 60, phase: 'running' });
  assert.match(card.element.querySelector('[data-timer-time]').textContent, /01:00/);
  assert.equal(card.element.querySelector('[data-timer-warning]').textContent, '1 minute left');

  card.destroy();
  dom.window.close();
});

test('paused and ended states are labelled, and stopped hides the card', () => {
  const { dom, timer } = loadTimer();
  const card = timer.create({ mount: document.getElementById('mount') });

  card.applyRemote({ durationSeconds: 300, remainingSeconds: 180, phase: 'paused' });
  assert.equal(card.element.dataset.timerPhase, 'paused');
  assert.equal(card.element.querySelector('[data-timer-phase]').textContent, 'Paused');

  card.applyRemote({ durationSeconds: 300, remainingSeconds: 0, phase: 'ended' });
  assert.equal(card.element.dataset.timerPhase, 'ended');
  assert.equal(card.element.querySelector('[data-timer-phase]').textContent, 'Time is up');
  assert.match(card.element.querySelector('[data-timer-time]').textContent, /00:00/);

  card.applyRemote({ durationSeconds: 300, remainingSeconds: 0, phase: 'stopped' });
  assert.equal(card.element.hidden, true);
  assert.equal(card.state(), null);

  card.destroy();
  dom.window.close();
});
