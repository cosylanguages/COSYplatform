const test = require('node:test');
const assert = require('node:assert/strict');
const { audioUploadMeta } = require('../shared/js/audio-upload.js');

test('strips codec parameters from the upload content type', () => {
  assert.deepEqual(audioUploadMeta('audio/webm;codecs=opus'), {
    contentType: 'audio/webm',
    extension: 'webm'
  });
});

test('maps the common recorder formats to a matching extension', () => {
  assert.deepEqual(audioUploadMeta('audio/mp4'), { contentType: 'audio/mp4', extension: 'm4a' });
  assert.deepEqual(audioUploadMeta('audio/ogg'), { contentType: 'audio/ogg', extension: 'ogg' });
  assert.deepEqual(audioUploadMeta('audio/mpeg'), { contentType: 'audio/mpeg', extension: 'mp3' });
  assert.deepEqual(audioUploadMeta('audio/x-m4a'), { contentType: 'audio/x-m4a', extension: 'm4a' });
});

test('falls back to webm when the browser gives no usable type', () => {
  assert.deepEqual(audioUploadMeta(''), { contentType: 'audio/webm', extension: 'webm' });
  assert.deepEqual(audioUploadMeta('application/octet-stream'), {
    contentType: 'application/octet-stream',
    extension: 'webm'
  });
});
