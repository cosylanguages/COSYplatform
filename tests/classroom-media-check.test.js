'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');

function makeDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'https://cosylanguages.test/classroom.html?mediaCheck=1',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const devices = [
    { kind: 'videoinput', deviceId: 'cam-1', label: 'Front camera' },
    { kind: 'audioinput', deviceId: 'mic-1', label: 'Built-in microphone' },
    { kind: 'audiooutput', deviceId: 'speaker-1', label: 'Built-in speaker' }
  ];
  const stream = {
    getTracks: () => [],
    getAudioTracks: () => [],
    getVideoTracks: () => []
  };
  Object.defineProperty(window.navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: async () => stream,
      enumerateDevices: async () => devices
    }
  });
  window.HTMLMediaElement.prototype.play = async () => {};
  return { dom, window };
}

test('the media check opens, lists devices and returns the join choice', async () => {
  const { dom, window } = makeDom();
  global.window = window;
  global.document = window.document;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: window.navigator });
  delete require.cache[require.resolve('../shared/js/classroom-media-check.js')];
  require('../shared/js/classroom-media-check.js');

  const promise = window.CosyMediaCheck.open();
  await new Promise((resolve) => setTimeout(resolve, 0));

  const overlay = document.querySelector('.cosy-media-check');
  assert.ok(overlay, 'overlay is rendered');
  assert.equal(overlay.querySelector('[data-device="camera"]').value, 'cam-1');
  assert.equal(overlay.querySelector('[data-device="microphone"]').value, 'mic-1');
  assert.equal(overlay.querySelector('[data-device="speaker"]').value, 'speaker-1');
  assert.match(overlay.textContent, /Check your camera and microphone/);

  overlay.querySelector('[data-action="join"]').click();
  const choice = await promise;
  assert.deepEqual(choice, {
    proceed: true,
    cameraOn: true,
    micOn: true,
    cameraDeviceId: 'cam-1',
    microphoneDeviceId: 'mic-1',
    speakerDeviceId: 'speaker-1'
  });
  assert.equal(document.querySelector('.cosy-media-check'), null);
  dom.window.close();
});

test('camera-off and audio-only return the right flags', async () => {
  const { dom, window } = makeDom();
  global.window = window;
  global.document = window.document;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: window.navigator });
  delete require.cache[require.resolve('../shared/js/classroom-media-check.js')];
  require('../shared/js/classroom-media-check.js');

  const cameraOffPromise = window.CosyMediaCheck.open();
  await new Promise((resolve) => setTimeout(resolve, 0));
  document.querySelector('[data-action="camera-off"]').click();
  const cameraOff = await cameraOffPromise;
  assert.equal(cameraOff.proceed, true);
  assert.equal(cameraOff.cameraOn, false);
  assert.equal(cameraOff.micOn, true);

  const audioOnlyPromise = window.CosyMediaCheck.open();
  await new Promise((resolve) => setTimeout(resolve, 0));
  document.querySelector('[data-action="audio-only"]').click();
  const audioOnly = await audioOnlyPromise;
  assert.equal(audioOnly.proceed, true);
  assert.equal(audioOnly.cameraOn, false);
  assert.equal(audioOnly.audioOnly, true);

  const cancelPromise = window.CosyMediaCheck.open();
  await new Promise((resolve) => setTimeout(resolve, 0));
  document.querySelector('[data-action="cancel"]').click();
  const cancelled = await cancelPromise;
  assert.equal(cancelled.proceed, false);
  dom.window.close();
});

test('the classroom wires the check behind ?mediaCheck=1 without changing the default path', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /get\('mediaCheck'\) === '1'/);
  assert.match(html, /CosyMediaCheck\.open/);
  assert.match(html, /startVideoCallNow/);
  assert.match(html, /startWithVideoMuted: startVideoMuted/);
  assert.match(html, /startAudioOnly/);
  assert.match(html, /classroom-media-check\.css/);
  assert.match(html, /classroom-media-check\.js/);
  assert.match(html, /skipMediaCheck: true/);
});

test('the preview page and translations exist', () => {
  const preview = fs.readFileSync(path.join(ROOT, 'prototypes/media-check-preview.html'), 'utf8');
  assert.match(preview, /CosyMediaCheck\.open/);
  assert.match(preview, /classroom-media-check\.css/);
  assert.match(preview, /classroom-media-check\.js/);

  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${lang}.json`), 'utf8'));
    for (const key of [
      'classroom.mediaCheckTitle',
      'classroom.mediaCheckJoin',
      'classroom.mediaCheckJoinCameraOff',
      'classroom.mediaCheckJoinAudioOnly',
      'classroom.mediaCheckPermission',
      'classroom.mediaCheckNoDevices'
    ]) {
      assert.equal(typeof dictionary[key], 'string', `${lang} has ${key}`);
      assert.ok(dictionary[key].length > 0, `${lang}.${key} is not empty`);
    }
  }
});
