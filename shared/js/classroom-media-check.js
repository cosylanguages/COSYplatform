/**
 * Pre-class media check.
 *
 * Opens a local preview, lets the learner pick devices, test the microphone and
 * speaker, then resolves with the join choice. It never joins a call itself.
 */
(function () {
  const DEFAULT_LABELS = {
    title: 'Check your camera and microphone',
    subtitle: 'This preview stays on your device. Nothing is recorded.',
    camera: 'Camera',
    microphone: 'Microphone',
    speaker: 'Speaker',
    micLevel: 'Microphone level',
    testSpeaker: 'Play test sound',
    join: 'Join with camera on',
    joinCameraOff: 'Join camera off',
    joinAudioOnly: 'Join audio only',
    cancel: 'Cancel',
    retry: 'Try again',
    permissionDenied: 'Camera or microphone permission was denied. You can still join and grant access in the call.',
    noDevices: 'No camera or microphone was found. You can still join and check your devices in the call.',
    ready: 'Ready when you are.',
    cameraOn: 'Camera is on',
    cameraOff: 'Camera is off',
    audioOnly: 'Audio only'
  };

  let state = null;

  function createOverlay(labels) {
    const overlay = document.createElement('div');
    overlay.className = 'cosy-media-check';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', labels.title);
    overlay.innerHTML = `
      <div class="cosy-media-check__card">
        <div class="cosy-media-check__head">
          <div>
            <p class="cosy-media-check__kicker">Before class</p>
            <h2 class="cosy-media-check__title"></h2>
            <p class="cosy-media-check__subtitle"></p>
          </div>
          <button type="button" class="cosy-media-check__close" aria-label="Close">&times;</button>
        </div>
        <div class="cosy-media-check__body">
          <div class="cosy-media-check__preview">
            <video class="cosy-media-check__video" autoplay playsinline muted></video>
            <div class="cosy-media-check__video-empty" hidden>
              <span class="cosy-media-check__video-icon">◉</span>
              <span>Camera preview is off</span>
            </div>
            <span class="cosy-media-check__badge" data-state="ready"></span>
          </div>
          <div class="cosy-media-check__controls">
            <label class="cosy-media-check__field">
              <span class="cosy-media-check__label" data-for="camera"></span>
              <select class="cosy-media-check__select" data-device="camera"></select>
            </label>
            <label class="cosy-media-check__field">
              <span class="cosy-media-check__label" data-for="microphone"></span>
              <select class="cosy-media-check__select" data-device="microphone"></select>
            </label>
            <div class="cosy-media-check__field">
              <span class="cosy-media-check__label" data-for="mic-level"></span>
              <div class="cosy-media-check__meter" aria-hidden="true"><span></span></div>
            </div>
            <label class="cosy-media-check__field">
              <span class="cosy-media-check__label" data-for="speaker"></span>
              <select class="cosy-media-check__select" data-device="speaker"></select>
            </label>
            <button type="button" class="cosy-media-check__test"></button>
            <p class="cosy-media-check__status" role="status"></p>
          </div>
        </div>
        <div class="cosy-media-check__actions">
          <button type="button" class="cosy-media-check__button cosy-media-check__button--ghost" data-action="cancel"></button>
          <button type="button" class="cosy-media-check__button cosy-media-check__button--ghost" data-action="audio-only"></button>
          <button type="button" class="cosy-media-check__button cosy-media-check__button--secondary" data-action="camera-off"></button>
          <button type="button" class="cosy-media-check__button cosy-media-check__button--primary" data-action="join"></button>
        </div>
      </div>
    `;

    const setText = (selector, value) => {
      const el = overlay.querySelector(selector);
      if (el) el.textContent = value;
    };
    setText('.cosy-media-check__title', labels.title);
    setText('.cosy-media-check__subtitle', labels.subtitle);
    setText('.cosy-media-check__label[data-for="camera"]', labels.camera);
    setText('.cosy-media-check__label[data-for="microphone"]', labels.microphone);
    setText('.cosy-media-check__label[data-for="mic-level"]', labels.micLevel);
    setText('.cosy-media-check__label[data-for="speaker"]', labels.speaker);
    setText('.cosy-media-check__test', labels.testSpeaker);
    setText('[data-action="join"]', labels.join);
    setText('[data-action="camera-off"]', labels.joinCameraOff);
    setText('[data-action="audio-only"]', labels.joinAudioOnly);
    setText('[data-action="cancel"]', labels.cancel);
    setText('.cosy-media-check__status', labels.ready);

    return overlay;
  }

  function stopStream(stream) {
    if (stream) stream.getTracks().forEach((track) => track.stop());
  }

  function fillSelect(select, devices, fallbackLabel, selectedId) {
    if (!select) return;
    select.innerHTML = '';
    if (!devices.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = fallbackLabel;
      select.appendChild(option);
      select.disabled = true;
      return;
    }
    devices.forEach((device, index) => {
      const option = document.createElement('option');
      option.value = device.deviceId || '';
      option.textContent = device.label || `${fallbackLabel} ${index + 1}`;
      if (selectedId && device.deviceId === selectedId) option.selected = true;
      select.appendChild(option);
    });
    select.disabled = false;
  }

  async function open(options) {
    if (state && state.overlay) return state.promise;
    const input = options || {};
    const labels = Object.assign({}, DEFAULT_LABELS, input.labels || {});
    const overlay = createOverlay(labels);
    document.body.appendChild(overlay);

    let resolvePromise;
    const promise = new Promise((resolve) => { resolvePromise = resolve; });
    state = {
      overlay,
      promise,
      resolve: resolvePromise,
      stream: null,
      audioContext: null,
      analyser: null,
      animation: null,
      devices: { cameras: [], microphones: [], speakers: [] },
      selected: { camera: '', microphone: '', speaker: '' },
      cameraOn: true,
      micOn: true
    };

    const video = overlay.querySelector('.cosy-media-check__video');
    const videoEmpty = overlay.querySelector('.cosy-media-check__video-empty');
    const badge = overlay.querySelector('.cosy-media-check__badge');
    const status = overlay.querySelector('.cosy-media-check__status');
    const meter = overlay.querySelector('.cosy-media-check__meter span');
    const cameraSelect = overlay.querySelector('[data-device="camera"]');
    const micSelect = overlay.querySelector('[data-device="microphone"]');
    const speakerSelect = overlay.querySelector('[data-device="speaker"]');
    const testButton = overlay.querySelector('.cosy-media-check__test');

    function setBadge(text, tone) {
      if (!badge) return;
      badge.textContent = text;
      badge.dataset.state = tone || 'ready';
    }

    function stopMeter() {
      if (state.animation) cancelAnimationFrame(state.animation);
      state.animation = null;
      if (state.audioContext) {
        state.audioContext.close().catch(() => {});
        state.audioContext = null;
      }
      state.analyser = null;
    }

    function startMeter(stream) {
      stopMeter();
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass || !stream.getAudioTracks().length) return;
      try {
        state.audioContext = new AudioContextClass();
        const source = state.audioContext.createMediaStreamSource(stream);
        state.analyser = state.audioContext.createAnalyser();
        state.analyser.fftSize = 512;
        source.connect(state.analyser);
        const data = new Uint8Array(state.analyser.fftSize);
        const tick = () => {
          if (!state || !state.analyser) return;
          state.analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            const value = (data[i] - 128) / 128;
            sum += value * value;
          }
          const level = Math.min(1, Math.sqrt(sum / data.length) * 4);
          if (meter) meter.style.width = `${Math.max(4, Math.round(level * 100))}%`;
          state.animation = requestAnimationFrame(tick);
        };
        tick();
      } catch (err) {
        console.warn('Microphone meter unavailable:', err);
      }
    }

    async function refreshDevices() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      state.devices.cameras = devices.filter((device) => device.kind === 'videoinput');
      state.devices.microphones = devices.filter((device) => device.kind === 'audioinput');
      state.devices.speakers = devices.filter((device) => device.kind === 'audiooutput');
      fillSelect(cameraSelect, state.devices.cameras, labels.camera, state.selected.camera);
      fillSelect(micSelect, state.devices.microphones, labels.microphone, state.selected.microphone);
      fillSelect(speakerSelect, state.devices.speakers, labels.speaker, state.selected.speaker);
      if (!state.selected.camera && cameraSelect.value) state.selected.camera = cameraSelect.value;
      if (!state.selected.microphone && micSelect.value) state.selected.microphone = micSelect.value;
      if (!state.selected.speaker && speakerSelect.value) state.selected.speaker = speakerSelect.value;
      if (!state.devices.speakers.length) {
        speakerSelect.disabled = true;
        testButton.disabled = true;
      }
    }

    async function startPreview() {
      stopStream(state.stream);
      state.stream = null;
      const constraints = {
        video: state.selected.camera ? { deviceId: { exact: state.selected.camera } } : true,
        audio: state.selected.microphone ? { deviceId: { exact: state.selected.microphone } } : true
      };
      try {
        state.stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = state.stream;
        videoEmpty.hidden = true;
        video.hidden = false;
        startMeter(state.stream);
        await refreshDevices();
        status.textContent = labels.ready;
        setBadge(labels.cameraOn, 'ready');
      } catch (err) {
        console.warn('Media check could not start preview:', err);
        videoEmpty.hidden = false;
        video.hidden = true;
        setBadge(labels.cameraOff, 'warning');
        status.textContent = err && err.name === 'NotAllowedError' ? labels.permissionDenied : labels.noDevices;
      }
    }

    function finish(result) {
      stopMeter();
      stopStream(state.stream);
      state.stream = null;
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      state = null;
      resolvePromise(result);
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') finish({ proceed: false });
    }
    document.addEventListener('keydown', onKeyDown);

    overlay.querySelector('.cosy-media-check__close').addEventListener('click', () => {
      finish({ proceed: false });
    });
    overlay.querySelector('[data-action="cancel"]').addEventListener('click', () => {
      finish({ proceed: false });
    });
    overlay.querySelector('[data-action="join"]').addEventListener('click', () => {
      finish({
        proceed: true,
        cameraOn: true,
        micOn: true,
        cameraDeviceId: state.selected.camera,
        microphoneDeviceId: state.selected.microphone,
        speakerDeviceId: state.selected.speaker
      });
    });
    overlay.querySelector('[data-action="camera-off"]').addEventListener('click', () => {
      finish({
        proceed: true,
        cameraOn: false,
        micOn: true,
        cameraDeviceId: state.selected.camera,
        microphoneDeviceId: state.selected.microphone,
        speakerDeviceId: state.selected.speaker
      });
    });
    overlay.querySelector('[data-action="audio-only"]').addEventListener('click', () => {
      finish({
        proceed: true,
        cameraOn: false,
        micOn: true,
        audioOnly: true,
        cameraDeviceId: state.selected.camera,
        microphoneDeviceId: state.selected.microphone,
        speakerDeviceId: state.selected.speaker
      });
    });

    cameraSelect.addEventListener('change', () => {
      state.selected.camera = cameraSelect.value;
      startPreview();
    });
    micSelect.addEventListener('change', () => {
      state.selected.microphone = micSelect.value;
      startPreview();
    });
    speakerSelect.addEventListener('change', () => {
      state.selected.speaker = speakerSelect.value;
    });

    testButton.addEventListener('click', () => {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 660;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.45);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.5);
      oscillator.onended = () => context.close().catch(() => {});
      status.textContent = 'Test sound played.';
    });

    await startPreview();
    return promise;
  }

  window.CosyMediaCheck = {
    open,
    isOpen: () => Boolean(state)
  };
})();
