/**
 * @file js/player.js
 * @description Motor de reproducción de audio híbrido (HTML5 Audio + HLS.js) de alta estabilidad.
 * Gestiona flujos MP3/AAC (Shoutcast/Icecast) y HLS (.m3u8 de RTVE) con cancelación inmediata
 * de cargas previas (AbortController + loadSessionId + limpieza estricta de <audio>/HLS)
 * para evitar bloqueos al cambiar de emisora tras largos periodos de escucha.
 */

class AudioPlayerService {
  constructor() {
    // Instancia central del elemento HTML5 Audio
    this.audio = new Audio();
    this.audio.preload = 'none';

    // Instancia activa de Hls.js para transmisiones .m3u8
    this.hls = null;

    // Emisora actualmente seleccionada
    this.currentStation = null;

    // Estados posibles: 'IDLE', 'BUFFERING', 'PLAYING', 'PAUSED', 'ERROR'
    this.state = 'IDLE';

    // Identificador incremental de sesión de carga para descartar eventos tardíos de emisoras previas
    this.loadSessionId = 0;

    // AbortController asociado a la carga activa para cancelar peticiones pendientes
    this.loadAbortController = null;

    // Bandera interna para ignorar eventos 'error' o 'pause' generados por nuestra propia limpieza
    this._isResetting = false;

    // Promesa compartida para carga diferida (lazy-load) de Hls.js bajo demanda
    this._hlsLoaderPromise = null;

    // Control de reintentos automáticos en caso de caída temporal del stream
    this.retryCount = 0;
    this.maxRetries = 3;
    this.retryTimer = null;
    this.hlsRecoveryCount = 0;

    // Callbacks de suscripción a eventos
    this.listeners = {
      stateChange: [],
      error: [],
      stationChange: [],
      volumeChange: []
    };

    // Restaurar volumen guardado o usar 80% por defecto
    const savedVolume = parseFloat(localStorage.getItem('tunein_volume'));
    this.audio.volume = isNaN(savedVolume) ? 0.8 : Math.max(0, Math.min(1, savedVolume));

    this._bindAudioEvents();
  }

  /**
   * Traduce mensajes de error del motor usando i18n si está disponible.
   * @private
   */
  _t(key, fallback) {
    return typeof window !== 'undefined' && typeof window.t === 'function'
      ? window.t(key)
      : fallback;
  }

  /**
   * Suscribe escuchadores a los eventos nativos del elemento de audio.
   * @private
   */
  _bindAudioEvents() {
    this.audio.addEventListener('loadstart', () => {
      if (this._isResetting || !this.currentStation) return;
      this._setState('BUFFERING');
    });

    this.audio.addEventListener('waiting', () => {
      if (this._isResetting || !this.currentStation) return;
      this._setState('BUFFERING');
    });

    this.audio.addEventListener('playing', () => {
      if (this._isResetting) return;
      this.retryCount = 0;
      this.hlsRecoveryCount = 0;
      this._setState('PLAYING');
    });

    this.audio.addEventListener('pause', () => {
      if (this._isResetting) return;
      if (this.state !== 'BUFFERING' && this.state !== 'ERROR' && this.state !== 'IDLE') {
        this._setState('PAUSED');
      }
    });

    this.audio.addEventListener('error', (e) => {
      // Ignorar errores provocados durante el reseteo intencional del elemento <audio>
      if (this._isResetting || !this.currentStation || !this.audio.getAttribute('src')) return;
      console.warn('[AudioPlayer] Error en elemento HTML5 Audio:', e);
      this._handleStreamError(
        this._t('player.errDecode', 'Error al decodificar la señal de audio de la emisora.'),
        this.loadSessionId
      );
    });
  }

  /**
   * Registra un callback para eventos específicos del reproductor.
   * @param {'stateChange'|'error'|'stationChange'|'volumeChange'} event
   * @param {Function} callback
   */
  on(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  /**
   * Emite un evento a todos los escuchadores registrados.
   * @private
   */
  _emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`[AudioPlayer] Error en callback de evento ${event}:`, err);
        }
      });
    }
  }

  /**
   * Actualiza el estado de reproducción y notifica a la interfaz de usuario.
   * @private
   */
  _setState(newState) {
    this.state = newState;
    this._emit('stateChange', { state: this.state, station: this.currentStation });
  }

  /**
   * Aborta y limpia inmediatamente cualquier carga de red, temporizador, instancia HLS
   * y buffer de audio pendiente de la emisora anterior.
   * @returns {number} Nuevo ID de sesión de carga
   * @private
   */
  _abortAndResetStream() {
    // 1. Invalidar cualquier callback o promesa pendiente de la emisora anterior
    this.loadSessionId += 1;

    // 2. Abortar peticiones activas vinculadas al AbortController
    if (this.loadAbortController) {
      try {
        this.loadAbortController.abort();
      } catch {}
    }
    this.loadAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;

    // 3. Cancelar cualquier reintento programado
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    // 4. Desmontar completamente Hls.js y resetear el elemento <audio> para liberar sockets colgados
    this._isResetting = true;
    try {
      this._cleanupHls();
      this.audio.pause();
      this.audio.removeAttribute('src');
      // Forzar al navegador a cerrar la conexión HTTP del stream anterior inmediatamente
      this.audio.load();
    } catch (err) {
      console.warn('[AudioPlayer] Aviso limpiando stream anterior:', err);
    } finally {
      this._isResetting = false;
    }

    return this.loadSessionId;
  }

  /**
   * Carga y reproduce la emisora especificada.
   * Cancela siempre cualquier carga previa pendiente antes de iniciar la nueva señal.
   * @param {Object} station Objeto con metadatos y URL de la emisora
   */
  playStation(station) {
    if (!station || !station.streamUrl) {
      console.error('[AudioPlayer] Emisora inválida o sin URL de transmisión.');
      return;
    }

    // Si es la misma emisora y simplemente estaba pausada con fuente válida, reanudar
    const isSameStation = this.currentStation && this.currentStation.id === station.id;
    if (isSameStation && this.state === 'PAUSED' && (this.audio.getAttribute('src') || this.hls)) {
      this.resume();
      return;
    }

    // Abortar inmediatamente cualquier petición o stream anterior
    const sessionId = this._abortAndResetStream();

    this.retryCount = 0;
    this.hlsRecoveryCount = 0;
    this.currentStation = station;
    this._emit('stationChange', this.currentStation);
    this._setState('BUFFERING');

    const isHlsUrl = station.streamUrl.includes('.m3u8') || station.protocol === 'hls';

    if (isHlsUrl) {
      this._playHlsStream(station.streamUrl, sessionId);
    } else {
      this._playDirectStream(station.streamUrl, sessionId);
    }
  }

  /**
   * Carga Hls.js de forma diferida (lazy-load) únicamente cuando el usuario sintoniza
   * una emisora HLS (.m3u8), ahorrando >400 KB de JavaScript en la carga inicial.
   * @returns {Promise<boolean>}
   * @private
   */
  _ensureHlsLibrary() {
    if (typeof Hls !== 'undefined') return Promise.resolve(true);
    if (this._hlsLoaderPromise) return this._hlsLoaderPromise;

    this._hlsLoaderPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
      script.async = true;
      script.onload = () => resolve(typeof Hls !== 'undefined');
      script.onerror = () => {
        this._hlsLoaderPromise = null;
        resolve(false);
      };
      document.head.appendChild(script);
    });

    return this._hlsLoaderPromise;
  }

  /**
   * Reproduce una señal HLS (.m3u8) empleando Hls.js (cargado bajo demanda) o soporte nativo (Safari),
   * aislando sus eventos al sessionId actual para evitar bloqueos por cambios rápidos.
   * @private
   */
  async _playHlsStream(url, sessionId) {
    // Soporte nativo prioritario en Safari (no necesita descargar Hls.js)
    if (this.audio.canPlayType('application/vnd.apple.mpegurl') && typeof Hls === 'undefined') {
      this.audio.src = url;
      this.audio.play().catch((err) => {
        if (sessionId !== this.loadSessionId) return;
        if (err && err.name === 'AbortError') return;
        console.warn('[AudioPlayer] Error al iniciar reproducción nativa HLS:', err);
        this._setState('PAUSED');
      });
      return;
    }

    const hlsLoaded = await this._ensureHlsLibrary();
    // Si el usuario cambió de emisora mientras descargaba Hls.js, abortar limpiamente
    if (sessionId !== this.loadSessionId) return;

    if (hlsLoaded && typeof Hls !== 'undefined' && Hls.isSupported()) {
      const hlsInstance = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 20,
        maxBufferLength: 25,
        manifestLoadingTimeOut: 10000,
        levelLoadingTimeOut: 10000,
        fragLoadingTimeOut: 12000
      });

      this.hls = hlsInstance;

      // Si se aborta el AbortController, destruir esta instancia de inmediato
      if (this.loadAbortController) {
        this.loadAbortController.signal.addEventListener(
          'abort',
          () => {
            if (this.hls === hlsInstance) {
              this._cleanupHls();
            } else {
              try {
                hlsInstance.stopLoad();
                hlsInstance.destroy();
              } catch {}
            }
          },
          { once: true }
        );
      }

      hlsInstance.loadSource(url);
      hlsInstance.attachMedia(this.audio);

      hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
        if (sessionId !== this.loadSessionId || this.hls !== hlsInstance) return;
        this.audio.play().catch((err) => {
          if (sessionId !== this.loadSessionId) return;
          if (err && err.name === 'AbortError') return;
          console.warn('[AudioPlayer] Autoplay bloqueado o error en HLS:', err);
          this._setState('PAUSED');
        });
      });

      hlsInstance.on(Hls.Events.ERROR, (event, data) => {
        // Descartar por completo errores de sesiones HLS ya canceladas
        if (sessionId !== this.loadSessionId || this.hls !== hlsInstance) return;
        if (!data.fatal) return;

        console.warn('[AudioPlayer] Error fatal HLS.js:', data.type, data.details);
        this.hlsRecoveryCount += 1;

        if (this.hlsRecoveryCount <= 2) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hlsInstance.startLoad();
            return;
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hlsInstance.recoverMediaError();
            return;
          }
        }

        this._cleanupHls();
        this._handleStreamError(
          this._t('player.errHlsFatal', 'Fallo irrecuperable en la transmisión HLS.'),
          sessionId
        );
      });
    } else if (this.audio.canPlayType('application/vnd.apple.mpegurl')) {
      this.audio.src = url;
      this.audio.play().catch((err) => {
        if (sessionId !== this.loadSessionId) return;
        if (err && err.name === 'AbortError') return;
        console.warn('[AudioPlayer] Error al iniciar reproducción nativa HLS:', err);
        this._setState('PAUSED');
      });
    } else {
      this._handleStreamError(
        this._t('player.errHlsUnsupported', 'Tu navegador no admite reproducción de transmisiones HLS.'),
        sessionId
      );
    }
  }

  /**
   * Reproduce una señal de audio directa (MP3 / AAC / Icecast / Shoutcast).
   * @private
   */
  _playDirectStream(url, sessionId) {
    const cacheBuster = (url.includes('?') ? '&' : '?') + 't=' + Date.now();
    this.audio.src = url + cacheBuster;
    this.audio.play().catch((err) => {
      if (sessionId !== this.loadSessionId) return;
      if (err && err.name === 'AbortError') return;
      console.warn('[AudioPlayer] Autoplay bloqueado o error al reproducir MP3 directo:', err);
      this._setState('PAUSED');
    });
  }

  /**
   * Detiene la carga, desacopla media y destruye recursos asociados a Hls.js.
   * @private
   */
  _cleanupHls() {
    if (this.hls) {
      const instance = this.hls;
      this.hls = null;
      try {
        instance.stopLoad();
        instance.detachMedia();
        instance.destroy();
      } catch (err) {
        console.warn('[AudioPlayer] Aviso destruyendo instancia HLS:', err);
      }
    }
  }

  /**
   * Gestiona errores de emisión implementando reintentos exponenciales vinculados a la sesión actual.
   * @private
   */
  _handleStreamError(message, sessionId) {
    if (sessionId !== undefined && sessionId !== this.loadSessionId) return;

    if (this.retryCount < this.maxRetries && this.currentStation) {
      this.retryCount += 1;
      const delay = this.retryCount * 2000;
      const targetStation = this.currentStation;
      console.log(`[AudioPlayer] Reintentando conexión (${this.retryCount}/${this.maxRetries}) en ${delay}ms...`);
      this._setState('BUFFERING');
      this.retryTimer = setTimeout(() => {
        if (sessionId !== this.loadSessionId || !this.currentStation || this.currentStation.id !== targetStation.id) {
          return;
        }
        // Reconectar limpiamente sin perder el contador de reintentos
        const nextRetryCount = this.retryCount;
        const newSessionId = this._abortAndResetStream();
        this.retryCount = nextRetryCount;
        const isHlsUrl = targetStation.streamUrl.includes('.m3u8') || targetStation.protocol === 'hls';
        if (isHlsUrl) {
          this._playHlsStream(targetStation.streamUrl, newSessionId);
        } else {
          this._playDirectStream(targetStation.streamUrl, newSessionId);
        }
      }, delay);
    } else {
      this._setState('ERROR');
      this._emit('error', {
        message: message || this._t('player.errConnect', 'No se pudo conectar con la emisora.'),
        station: this.currentStation
      });
    }
  }

  /**
   * Pausa la transmisión en directo.
   */
  pause() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.audio.pause();
    this._setState('PAUSED');
  }

  /**
   * Reanuda la reproducción de la emisora actual.
   */
  resume() {
    if (!this.currentStation) return;

    // Si el elemento no tiene fuente activa (p. ej. tras error o limpieza), recargar la emisora
    if (!this.audio.getAttribute('src') && !this.hls) {
      this.playStation(this.currentStation);
      return;
    }

    const sessionId = this.loadSessionId;
    this.audio.play().catch((err) => {
      if (sessionId !== this.loadSessionId) return;
      if (err && err.name === 'AbortError') return;
      console.error('[AudioPlayer] Error al reanudar reproducción:', err);
      // Si falló reanudar un stream directo caducado, reconectar desde cero
      this.playStation(this.currentStation);
    });
  }

  /**
   * Alterna entre reproducir y pausar.
   */
  togglePlay() {
    if (this.state === 'PLAYING' || this.state === 'BUFFERING') {
      this.pause();
    } else if (this.state === 'PAUSED' || this.state === 'IDLE' || this.state === 'ERROR') {
      if (this.currentStation) {
        if (this.state === 'ERROR') {
          this.playStation(this.currentStation);
        } else {
          this.resume();
        }
      }
    }
  }

  /**
   * Establece el volumen de salida (0.0 a 1.0) y lo almacena localmente.
   * @param {number} val
   */
  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, val));
    this.audio.volume = clamped;
    localStorage.setItem('tunein_volume', clamped);
    this._emit('volumeChange', clamped);
  }

  /**
   * Silencia o restablece el audio.
   */
  toggleMute() {
    this.audio.muted = !this.audio.muted;
    this._emit('volumeChange', this.audio.muted ? 0 : this.audio.volume);
    return this.audio.muted;
  }
}

// Exportación modular para navegador y tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AudioPlayerService };
}
