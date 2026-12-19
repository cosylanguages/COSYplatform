import assert from 'node:assert/strict';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { useClassroomSync } from '../web/src/hooks/useClassroomSync.js';

function installDom() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost/'
  });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    HTMLElement: globalThis.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  return {
    dom,
    restore() {
      globalThis.window = previous.window;
      globalThis.document = previous.document;
      globalThis.HTMLElement = previous.HTMLElement;
      globalThis.IS_REACT_ACT_ENVIRONMENT = previous.IS_REACT_ACT_ENVIRONMENT;
    }
  };
}

test('the hook falls back to Solo mode when there is no Supabase client', async () => {
  const environment = installDom();
  let latest = null;
  function Probe() {
    latest = useClassroomSync({ roomId: 'demo-room', role: 'student', enabled: false });
    return null;
  }

  const root = createRoot(environment.dom.window.document.getElementById('root'));
  try {
    await act(async () => {
      root.render(React.createElement(Probe));
    });
    assert.equal(latest.solo, true);
    assert.equal(latest.connected, false);
    assert.equal(latest.roomName, 'classroom:demo-room');
    assert.deepEqual(latest.presence, { teacher: 0, student: 1 });
    assert.equal(latest.sendSlideChange(2), false);
  } finally {
    await act(async () => {
      root.unmount();
    });
    environment.restore();
  }
});

test('the hook joins classroom:<room>, tracks presence and broadcasts with actor metadata', async () => {
  const environment = installDom();
  const calls = [];
  const channel = {
    on() { return channel; },
    subscribe(callback) {
      callback('SUBSCRIBED');
      return channel;
    },
    track(payload) {
      calls.push({ type: 'track', payload });
      return Promise.resolve();
    },
    send(message) {
      calls.push({ type: 'send', message });
      return Promise.resolve();
    },
    presenceState() {
      return {};
    }
  };
  const client = {
    channel(name, options) {
      calls.push({ type: 'channel', name, options });
      return channel;
    },
    removeChannel() {}
  };

  let latest = null;
  function Probe() {
    latest = useClassroomSync({
      client,
      roomId: 'demo-room',
      role: 'teacher',
      user: { id: 'teacher-1' },
      name: 'Ada',
      inputDebounceMs: 0
    });
    return null;
  }

  const root = createRoot(environment.dom.window.document.getElementById('root'));
  try {
    await act(async () => {
      root.render(React.createElement(Probe));
    });
    assert.equal(latest.solo, false);
    assert.equal(latest.connected, true);
    assert.equal(latest.roomName, 'classroom:demo-room');
    assert.equal(calls.find((call) => call.type === 'channel').name, 'classroom:demo-room');
    assert.deepEqual(calls.find((call) => call.type === 'track').payload.role, 'teacher');
    assert.equal(latest.sendSlideChange(3), true);
    assert.deepEqual(calls.find((call) => call.type === 'send').message.payload.from, {
      id: 'teacher-1',
      name: 'Ada',
      role: 'teacher'
    });

    await act(async () => {
      latest.sendExerciseInput({ slideId: 's4', gaps: { g1: 'put off' }, matching: {} });
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    const exercise = calls.filter((call) => call.type === 'send').at(-1);
    assert.equal(exercise.message.event, 'EXERCISE_INPUT');
    assert.deepEqual(exercise.message.payload.gaps, { g1: 'put off' });

    await act(async () => {
      latest.sendRevealAnswers(true);
      latest.sendHighlightWord({ term: 'put off', lookup: 'phrasal verb', slideId: 's4', slideIndex: 3 });
      latest.sendWordSaved('  look forward to  ');
    });
    const sends = calls.filter((call) => call.type === 'send');
    assert.equal(sends.at(-3).message.event, 'REVEAL_ANSWERS');
    assert.equal(sends.at(-3).message.payload.revealed, true);
    assert.equal(sends.at(-2).message.event, 'HIGHLIGHT_WORD');
    assert.equal(sends.at(-2).message.payload.term, 'put off');
    assert.equal(sends.at(-1).message.event, 'WORD_SAVED');
    assert.equal(sends.at(-1).message.payload.term, 'look forward to');
  } finally {
    await act(async () => {
      root.unmount();
    });
    environment.restore();
  }
});
