/**
 * @file js/audio-identifier.js
 * @description Servicio de reconocimiento acústico y metadatos en tiempo real (estilo AHA Music y Shazam).
 * Combina:
 * 1. Muestreo directo del Stream de la emisora en servidor (/api/identify).
 * 2. Captura acústica en vivo mediante micrófono (EXCLUSIVAMENTE bajo clic manual) remuestreada a 16000Hz.
 * 3. Fallback inteligente con catálogo musical (Apple Music / iTunes).
 * Totalmente integrado con i18n (ES / EN) y sin textos de relleno en metadatos vacíos.
 */

class AhaShazamIdentifierService {
  constructor() {
    this.apiEndpoint = 'https://api.audd.io/';
    this.defaultApiToken = 'test';
    this.isRecording = false;
    this.currentAudioContext = null;
    this.currentStream = null;
    this.currentFetchController = null;
  }

  /**
   * Helper de traducción integrado con window.t.
   * @private
   */
  _t(key, params = {}, fallback = '') {
    if (typeof window !== 'undefined' && typeof window.t === 'function') {
      return window.t(key, params);
    }
    return fallback || key;
  }

  /**
   * Verifica si el navegador soporta captura de audio mediante MediaDevices y Web Audio API.
   * @returns {boolean}
   */
  isSupported() {
    return !!(
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      (window.AudioContext || window.webkitAudioContext)
    );
  }

  /**
   * Realiza un remuestreo lineal de audio PCM a la tasa deseada (ej. 44.1k/48k -> 16kHz).
   * @param {Float32Array} sourceBuffer
   * @param {number} sourceRate
   * @param {number} targetRate
   * @returns {Float32Array}
   */
  downsampleBuffer(sourceBuffer, sourceRate, targetRate = 16000) {
    if (sourceRate === targetRate || sourceRate <= 0) {
      return sourceBuffer;
    }
    const sampleRateRatio = sourceRate / targetRate;
    const newLength = Math.round(sourceBuffer.length / sampleRateRatio);
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetSource = 0;

    while (offsetResult < result.length) {
      const nextOffsetSource = Math.round((offsetResult + 1) * sampleRateRatio);
      let accum = 0;
      let count = 0;
      for (let i = offsetSource; i < nextOffsetSource && i < sourceBuffer.length; i++) {
        accum += sourceBuffer[i];
        count++;
      }
      result[offsetResult] = count > 0 ? accum / count : 0;
      offsetResult++;
      offsetSource = nextOffsetSource;
    }
    return result;
  }

  /**
   * Convierte un Float32Array de muestras PCM a un contenedor WAV estándar (16-bit PCM, 16000Hz, Mono).
   * @param {Float32Array} pcmSamples
   * @param {number} sampleRate
   * @returns {Blob}
   */
  encodeWav(pcmSamples, sampleRate = 16000) {
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = pcmSamples.length * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < pcmSamples.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, pcmSamples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /**
   * Captura una muestra acústica mediante micrófono con remuestreo exacto a 16000Hz.
   * @param {number} durationMs
   * @param {Function} onTick
   * @returns {Promise<Blob>}
   */
  async recordAudioSnippet(durationMs = 5000, onTick = null) {
    if (!this.isSupported()) {
      throw new Error(this._t('aha.errUnsupported', {}, 'Tu navegador no soporta captura de audio mediante micrófono.'));
    }

    let audioStream = null;
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true
        }
      });
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        throw new Error(this._t('aha.errMicDenied', {}, 'Permiso de micrófono no concedido para escuchar.'));
      }
      throw new Error(this._t('aha.errAudioAccess', { msg: err.message }, `Error accediendo al audio: ${err.message}`));
    }

    this.currentStream = audioStream;
    this.isRecording = true;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextClass();
    this.currentAudioContext = audioCtx;

    const source = audioCtx.createMediaStreamSource(audioStream);
    const bufferSize = 4096;
    const recorderNode = audioCtx.createScriptProcessor(bufferSize, 1, 1);
    const audioData = [];

    recorderNode.onaudioprocess = (e) => {
      if (!this.isRecording) return;
      const inputData = e.inputBuffer.getChannelData(0);
      audioData.push(new Float32Array(inputData));
    };

    source.connect(recorderNode);
    recorderNode.connect(audioCtx.destination);

    return new Promise((resolve) => {
      let secondsLeft = Math.ceil(durationMs / 1000);
      if (typeof onTick === 'function') onTick(secondsLeft);

      const countdownInterval = setInterval(() => {
        secondsLeft--;
        if (secondsLeft >= 0 && typeof onTick === 'function') {
          onTick(secondsLeft);
        }
      }, 1000);

      const finishRecording = () => {
        clearInterval(countdownInterval);
        this.isRecording = false;

        try {
          recorderNode.disconnect();
          source.disconnect();
          if (audioCtx.state !== 'closed') audioCtx.close();
        } catch {}

        if (this.currentStream) {
          this.currentStream.getTracks().forEach((track) => track.stop());
          this.currentStream = null;
        }

        let totalLength = 0;
        for (let i = 0; i < audioData.length; i++) {
          totalLength += audioData[i].length;
        }

        const mergedSamples = new Float32Array(totalLength);
        let offset = 0;
        for (let i = 0; i < audioData.length; i++) {
          mergedSamples.set(audioData[i], offset);
          offset += audioData[i].length;
        }

        const targetRate = 16000;
        const downsampled = this.downsampleBuffer(mergedSamples, audioCtx.sampleRate || 44100, targetRate);
        const wavBlob = this.encodeWav(downsampled, targetRate);
        resolve(wavBlob);
      };

      setTimeout(finishRecording, durationMs);
    });
  }

  /**
   * Envía una petición de reconocimiento al backend serverless de Shazam (/api/identify).
   * @param {Object} payload { streamUrl, audioBase64 }
   * @returns {Promise<Object|null>}
   */
  async recognizeWithShazamServerless(payload = {}) {
    try {
      const controller = new AbortController();
      this.currentFetchController = controller;
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch('/api/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      if (this.currentFetchController === controller) {
        this.currentFetchController = null;
      }

      if (!response.ok) {
        console.warn(`[ShazamServerless] Status HTTP ${response.status}`);
        return null;
      }

      const data = await response.json();
      if (data && data.success && data.match && data.song) {
        return {
          song: data.song.trim(),
          composer: (data.composer || '').trim(),
          album: (data.album || '').trim(),
          artwork: data.artwork || '',
          songLink: data.url || '',
          recognizedBy: 'Shazam Official Engine (100% Free & Unlimited)'
        };
      }
      return null;
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        console.warn('[ShazamServerless] Error o timeout en reconocimiento:', err.message);
      }
      return null;
    }
  }

  /**
   * Envía la muestra acústica grabada a la API de reconocimiento de AudD como respaldo.
   * @param {Blob} audioBlob
   * @returns {Promise<Object|null>}
   */
  async recognizeWithAudD(audioBlob) {
    if (!audioBlob) return null;
    const formData = new FormData();
    formData.append('file', audioBlob, 'sample.wav');
    formData.append('api_token', this.defaultApiToken);
    formData.append('return', 'apple_music,spotify');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) return null;
      const data = await response.json();

      if (data.status === 'success' && data.result && data.result.title) {
        const res = data.result;
        let artwork = '';

        if (res.apple_music && res.apple_music.artwork && res.apple_music.artwork.url) {
          artwork = res.apple_music.artwork.url.replace('{w}x{h}', '600x600');
        } else if (res.spotify && res.spotify.album && res.spotify.album.images && res.spotify.album.images.length > 0) {
          artwork = res.spotify.album.images[0].url;
        }

        return {
          song: (res.title || '').trim(),
          composer: (res.artist || '').trim(),
          album: (res.album || '').trim(),
          releaseDate: res.release_date || '',
          artwork,
          songLink: res.song_link || '',
          recognizedBy: 'AHA Music / AudD Acoustic Engine'
        };
      }
      return null;
    } catch {
      clearTimeout(timeoutId);
      return null;
    }
  }

  /**
   * Método principal: orquesta el reconocimiento acústico en vivo.
   * El micrófono SOLO se activa en llamadas manuales (isAutomatic === false).
   * @param {Object} options
   * @returns {Promise<Object|null>}
   */
  async identifyPlayingMusic(options = {}) {
    let stateCallback = () => {};
    let isAutomatic = false;
    let station = null;

    if (typeof options === 'function') {
      stateCallback = options;
    } else if (options && typeof options === 'object') {
      if (typeof options.onProgress === 'function') stateCallback = options.onProgress;
      isAutomatic = !!options.isAutomatic;
      station = options.station || null;
    }

    try {
      // 1. PRIMER INTENTO: Muestreo de stream directo en servidor de Shazam
      if (station && station.streamUrl && !station.streamUrl.includes('.m3u8')) {
        stateCallback({
          state: 'ANALYZING',
          message: isAutomatic
            ? this._t('aha.statusAutoDirectStream', {}, '⚡ Identificando canción directamente del stream digital...')
            : this._t('aha.statusDirectStream', {}, '📡 Conectando con la señal en directo y analizando huella acústica...'),
          progress: 0,
          isAutomatic
        });

        const directResult = await this.recognizeWithShazamServerless({ streamUrl: station.streamUrl });
        if (directResult) {
          stateCallback({
            state: 'SUCCESS',
            message: this._t('aha.statusSuccess', {
              song: directResult.song,
              composer: directResult.composer ? ` (${directResult.composer})` : ''
            }),
            result: directResult,
            isAutomatic
          });
          return directResult;
        }
      }

      // 2. SEGUNDO INTENTO: Captura acústica en vivo (micrófono)
      // ESTRICTO: El micrófono NUNCA se activa en escaneos automáticos de fondo.
      if (isAutomatic) {
        stateCallback({
          state: 'NOT_FOUND',
          message: this._t('aha.statusAutoNotFound', {}, 'Emisión sin música identificable en este momento.'),
          result: null,
          isAutomatic: true
        });
        return null;
      }

      stateCallback({
        state: 'LISTENING',
        message: this._t('aha.statusListening', {}, '🎧 Escuchando audio en directo... Permanece escuchando unos segundos'),
        progress: 5,
        isAutomatic: false
      });

      const audioBlob = await this.recordAudioSnippet(5000, (secondsLeft) => {
        stateCallback({
          state: 'LISTENING',
          message: this._t('aha.statusListeningCount', { secs: secondsLeft }, `🎧 Escuchando audio... (${secondsLeft}s restantes)`),
          progress: secondsLeft,
          isAutomatic: false
        });
      });

      stateCallback({
        state: 'ANALYZING',
        message: this._t('aha.statusAnalyzing', {}, '🧠 Analizando huella acústica con el motor de Shazam...'),
        progress: 0,
        isAutomatic: false
      });

      const arrayBuffer = await audioBlob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Audio = btoa(binary);

      let identified = await this.recognizeWithShazamServerless({ audioBase64: base64Audio });

      if (!identified) {
        identified = await this.recognizeWithAudD(audioBlob);
      }

      if (identified && identified.song) {
        stateCallback({
          state: 'SUCCESS',
          message: this._t('aha.statusSuccess', {
            song: identified.song,
            composer: identified.composer ? ` (${identified.composer})` : ''
          }),
          result: identified,
          isAutomatic: false
        });
        return identified;
      }

      stateCallback({
        state: 'NOT_FOUND',
        message: this._t('aha.statusNotFound', {}, 'No se detectó una huella acústica clara en este instante. Prueba de nuevo en unos segundos.'),
        result: null,
        isAutomatic: false
      });
      return null;
    } catch (err) {
      if (!isAutomatic) {
        console.warn('[AhaShazamIdentifier] Error:', err);
      }
      stateCallback({
        state: 'ERROR',
        message: err.message || this._t('aha.errGeneric', {}, 'Error durante la captura o identificación del audio.'),
        error: err,
        isAutomatic
      });
      return null;
    }
  }

  /**
   * Cancela cualquier grabación o petición en curso y apaga inmediatamente el micrófono.
   */
  cancel() {
    this.isRecording = false;
    if (this.currentFetchController) {
      try {
        this.currentFetchController.abort();
      } catch {}
      this.currentFetchController = null;
    }
    if (this.currentAudioContext && this.currentAudioContext.state !== 'closed') {
      try {
        this.currentAudioContext.close();
      } catch {}
    }
    if (this.currentStream) {
      this.currentStream.getTracks().forEach((track) => track.stop());
      this.currentStream = null;
    }
  }
}

// Exportar instancia global única
const ahaShazamIdentifier = new AhaShazamIdentifierService();
