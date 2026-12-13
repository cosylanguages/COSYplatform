(function() {
  'use strict';

  const EXTENSIONS = {
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mpeg': 'mp3',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/aac': 'aac'
  };

  // Browsers append codec parameters to the blob type (audio/webm;codecs=opus).
  // Supabase Storage compares the content type against the bucket allow-list, so
  // upload the bare MIME type and pick an extension that matches it.
  function audioUploadMeta(blobType) {
    const contentType = String(blobType || 'audio/webm').split(';')[0].trim().toLowerCase();
    return {
      contentType: contentType,
      extension: EXTENSIONS[contentType] || 'webm'
    };
  }

  if (typeof window !== 'undefined') {
    window.CosyAudioUpload = { audioUploadMeta };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { audioUploadMeta };
  }
})();
