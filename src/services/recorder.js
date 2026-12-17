// Запись реального аудио с микрофона (MediaRecorder -> compact base64) для мультимодального Gemini Audio

const MAX_RECORD_SEC = 60;

let activeStream = null;
let activeRecorder = null;
let recordedChunks = [];
let chosenMime = 'audio/webm';
let startTs = 0;
let tickTimer = null;
let stopPromise = null;

export function isRecordingSupported() {
  return Boolean(
    typeof window !== 'undefined' &&
    navigator?.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function isRecordingActive() {
  return Boolean(activeRecorder && activeRecorder.state === 'recording');
}

function pickMimeType() {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg'
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // ignore unsupported check
    }
  }
  return '';
}

function normalizeMimeForGemini(rawMime) {
  const clean = String(rawMime || '').split(';')[0].trim().toLowerCase();
  if (clean === 'audio/webm' || clean === 'audio/mp4' || clean === 'audio/ogg' || clean === 'audio/wav' || clean === 'audio/mpeg') {
    return clean;
  }
  return 'audio/webm';
}

function cleanupResources() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (activeStream) {
    try {
      activeStream.getTracks().forEach((t) => t.stop());
    } catch {
      // ignore track stop error
    }
    activeStream = null;
  }
  activeRecorder = null;
  recordedChunks = [];
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      const comma = res.indexOf(',');
      resolve(comma >= 0 ? res.slice(comma + 1) : res);
    };
    reader.onerror = () => reject(new Error('Не удалось прочитать аудиозапись'));
    reader.readAsDataURL(blob);
  });
}

export async function startRecording({ onTick, onMaxDuration } = {}) {
  if (!isRecordingSupported()) {
    throw new Error('Запись голоса не поддерживается этим браузером');
  }
  if (isRecordingActive()) {
    cancelRecording();
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
  } catch (err) {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw new Error('Разреши доступ к микрофону в настройках браузера');
    }
    throw new Error('Не удалось подключить микрофон');
  }

  const mimeType = pickMimeType();
  const opts = { audioBitsPerSecond: 24000 };
  if (mimeType) opts.mimeType = mimeType;

  let recorder;
  try {
    recorder = new MediaRecorder(stream, opts);
  } catch {
    recorder = new MediaRecorder(stream);
  }

  activeStream = stream;
  activeRecorder = recorder;
  recordedChunks = [];
  chosenMime = recorder.mimeType || mimeType || 'audio/webm';
  startTs = Date.now();
  stopPromise = null;

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      recordedChunks.push(e.data);
    }
  };

  recorder.start(250);

  tickTimer = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTs) / 1000);
    if (typeof onTick === 'function') onTick(elapsed);
    if (elapsed >= MAX_RECORD_SEC) {
      if (typeof onMaxDuration === 'function') onMaxDuration(elapsed);
    }
  }, 250);

  return { ok: true };
}

export function cancelRecording() {
  if (activeRecorder) {
    try {
      activeRecorder.ondataavailable = null;
      activeRecorder.onstop = null;
      if (activeRecorder.state !== 'inactive') {
        activeRecorder.stop();
      }
    } catch {
      // ignore stop error
    }
  }
  cleanupResources();
}

export function stopRecording() {
  if (stopPromise) return stopPromise;
  if (!activeRecorder) {
    cleanupResources();
    return Promise.resolve({ base64: '', mimeType: 'audio/webm', durationSec: 0, sizeBytes: 0 });
  }

  const recorder = activeRecorder;
  const elapsedSec = Math.max(1, Math.round((Date.now() - startTs) / 1000));

  stopPromise = new Promise((resolve, reject) => {
    const finalize = async () => {
      try {
        const mimeRaw = chosenMime || recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordedChunks, { type: mimeRaw });
        const sizeBytes = blob.size;
        cleanupResources();
        if (sizeBytes < 400) {
          resolve({ base64: '', mimeType: normalizeMimeForGemini(mimeRaw), durationSec: 0, sizeBytes });
          return;
        }
        const base64 = await blobToBase64(blob);
        resolve({
          base64,
          mimeType: normalizeMimeForGemini(mimeRaw),
          durationSec: elapsedSec,
          sizeBytes
        });
      } catch (err) {
        cleanupResources();
        reject(err);
      } finally {
        stopPromise = null;
      }
    };

    if (recorder.state === 'inactive') {
      finalize();
      return;
    }

    recorder.onstop = finalize;
    recorder.onerror = () => {
      cleanupResources();
      stopPromise = null;
      reject(new Error('Ошибка при остановке записи'));
    };

    try {
      recorder.stop();
    } catch (err) {
      cleanupResources();
      stopPromise = null;
      reject(err);
    }
  });

  return stopPromise;
}
