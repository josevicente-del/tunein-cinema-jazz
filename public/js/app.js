/**
 * @file js/app.js
 * @description Controlador principal de la interfaz de usuario para TuneIn Cinema & Jazz PWA.
 * Gestiona:
 * - Proxy serverless de metadatos (/api/now-playing) con AbortController y ocultación de filas sin datos reales.
 * - Reproductor estable con cancelación inmediata de cargas al cambiar de emisora.
 * - Temporizador de apagado (Sleep Timer) independiente de cambios o reinicios de emisora.
 * - Contador de tiempo real de escucha acumulada para mostrar donaciones PayPal/QR tras 10 minutos.
 * - Internacionalización completa ES / EN con detección automática y persistencia en localStorage.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Helper seguro de traducción (conectado a js/i18n.js)
  const tr = (key, params = {}) => (typeof window.t === 'function' ? window.t(key, params) : key);
  const getLang = () => (window.i18n ? window.i18n.getLanguage() : 'es');

  // Inicialización del motor de audio
  const player = new AudioPlayerService();

  // Gestión de favoritos y filtros
  let favorites = JSON.parse(localStorage.getItem('tunein_favs') || '[]');
  let currentCategory = 'all';
  let searchQuery = '';

  // Elementos principales de la interfaz
  const stationsGrid = document.getElementById('stations-grid');
  const featuredRow = document.getElementById('featured-row');
  const searchInput = document.getElementById('search-input');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const currentStationTitle = document.getElementById('current-station-title');
  const currentStationDial = document.getElementById('current-station-dial');
  const currentStationLogo = document.getElementById('current-station-logo');
  const playPauseBtn = document.getElementById('play-pause-btn');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const spinnerIcon = document.getElementById('spinner-icon');
  const liveBadge = document.getElementById('live-badge');
  const volumeSlider = document.getElementById('volume-slider');
  const muteBtn = document.getElementById('mute-btn');
  const prevBtn = document.getElementById('prev-station-btn');
  const nextBtn = document.getElementById('next-station-btn');
  const visualizerContainer = document.getElementById('audio-visualizer');
  const activeStationPill = document.getElementById('active-station-genre');
  const catalogSubtitle = document.getElementById('catalog-subtitle');

  // Elementos de contadores en vivo, PWA e idioma
  const onlineCounterEl = document.getElementById('online-counter');
  const totalCounterEl = document.getElementById('total-counter');
  const onlineUnitEl = document.getElementById('online-unit');
  const totalUnitEl = document.getElementById('total-unit');
  const installPwaBtn = document.getElementById('install-pwa-btn');
  const langToggleBtn = document.getElementById('lang-toggle-btn');

  // Elementos del Banner Now Playing (sin texto de relleno cuando no hay datos reales)
  const nowPlayingBanner = document.getElementById('now-playing-banner');
  const npAlbumArt = document.getElementById('np-album-art');
  const npLiveTag = document.getElementById('np-live-tag');
  const npSongTitle = document.getElementById('np-song-title');
  const npComposerWrap = document.getElementById('np-composer-wrap');
  const npComposerName = document.getElementById('np-composer-name');
  const npAlbumWrap = document.getElementById('np-album-wrap');
  const npAlbumName = document.getElementById('np-album-name');
  const npStationSource = document.getElementById('np-station-source');
  const npBadgeText = document.getElementById('np-badge-text');
  const npMetaRow = document.getElementById('np-meta-row');
  const npEpgDetails = document.getElementById('np-epg-details');
  const npEpgPresenter = document.getElementById('np-epg-presenter');
  const npEpgTimeslot = document.getElementById('np-epg-timeslot');
  const npEpgGenre = document.getElementById('np-epg-genre');
  const npEpgDesc = document.getElementById('np-epg-desc');
  const npEpgLink = document.getElementById('np-epg-link');
  const npEpgSourceTag = document.getElementById('np-epg-source-tag');
  const npRefreshWebBtn = document.getElementById('np-refresh-web-btn');
  const npShareBtn = document.getElementById('np-share-btn');
  const npShareBtnText = document.getElementById('np-share-btn-text');

  // Elementos del Identificador Acústico Tipo AHA Music & Shazam
  const ahaShazamBox = document.getElementById('aha-shazam-box');
  const ahaListenBtn = document.getElementById('aha-listen-btn');
  const ahaBtnText = document.getElementById('aha-btn-text');
  const ahaStatusIndicator = document.getElementById('aha-status-indicator');
  const ahaStatusText = document.getElementById('aha-status-text');

  // Buscador manual e historial
  const npSearchContainer = document.getElementById('np-search-container');
  const npSearchForm = document.getElementById('np-search-form');
  const npSearchInput = document.getElementById('np-search-input');
  const npSearchBtn = document.getElementById('np-search-btn');
  const npSearchResults = document.getElementById('np-search-results');
  const npHistoryList = document.getElementById('np-history-list');
  const npHistoryClearBtn = document.getElementById('np-history-clear-btn');

  // Inicializar volumen en el deslizador
  if (volumeSlider) {
    volumeSlider.value = player.audio.volume * 100;
  }

  /* ==========================================================================
     UTILIDADES DE LIMPIEZA DE METADATOS (CERO PLACEHOLDERS)
     ========================================================================== */

  const GENERIC_PLACEHOLDERS = [
    /^compositor\s+(en\s+emisión|varios|de\s+cine|de\s+banda\s+sonora)$/i,
    /^banda\s+sonora(\s+original|\s*\/\s*álbum\s+oficial)?$/i,
    /^bande\s+originale\s+du\s+film$/i,
    /^unknown$/i,
    /^desconocido$/i,
    /^various(\s+artists)?$/i,
    /^varios(\s+artistas)?$/i,
    /^artista\s*\/\s*compositor$/i,
    /^tema\s+identificado$/i
  ];

  /**
   * Comprueba si un texto de metadato es un dato real y no un placeholder genérico.
   * @param {string} val
   * @returns {string} Cadena limpia o '' si es vacía/placeholder
   */
  function cleanRealMeta(val) {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (!trimmed || trimmed.length < 2) return '';
    if (GENERIC_PLACEHOLDERS.some((rx) => rx.test(trimmed))) return '';
    return trimmed;
  }

  /**
   * Muestra únicamente las filas de Compositor y Álbum que contengan datos reales.
   * Si ninguno tiene datos reales, oculta por completo la fila #np-meta-row.
   * @param {string} composer
   * @param {string} album
   */
  function applyRealMetaRows(composer, album) {
    const realComposer = cleanRealMeta(composer);
    const realAlbum = cleanRealMeta(album);

    if (npComposerWrap && npComposerName) {
      if (realComposer) {
        npComposerName.textContent = realComposer;
        npComposerWrap.style.display = 'inline-flex';
      } else {
        npComposerName.textContent = '';
        npComposerWrap.style.display = 'none';
      }
    }

    if (npAlbumWrap && npAlbumName) {
      if (realAlbum) {
        npAlbumName.textContent = realAlbum;
        npAlbumWrap.style.display = 'inline-flex';
      } else {
        npAlbumName.textContent = '';
        npAlbumWrap.style.display = 'none';
      }
    }

    if (npMetaRow) {
      npMetaRow.style.display = realComposer || realAlbum ? 'flex' : 'none';
    }
  }

  /**
   * Formatea un número según el idioma activo.
   * @param {number} num
   * @returns {string}
   */
  function formatNumber(num) {
    const locale = getLang() === 'en' ? 'en-US' : 'es-ES';
    return new Intl.NumberFormat(locale).format(num);
  }

  /**
   * Actualiza los textos de los filtros de categoría y subtítulo del catálogo según idioma.
   */
  function updateCategoryLabels() {
    const total = STATIONS.length;
    const soundtrackCount = STATIONS.filter((s) =>
      s.categories ? s.categories.includes('soundtrack') : s.category === 'soundtrack'
    ).length;
    const jazzCount = STATIONS.filter((s) =>
      s.categories ? s.categories.includes('jazz') : s.category === 'jazz'
    ).length;
    const spanishCount = STATIONS.filter((s) => !!s.isSpanish).length;

    const filterAll = document.getElementById('filter-all');
    const filterSoundtrack = document.getElementById('filter-soundtrack');
    const filterJazz = document.getElementById('filter-jazz');
    const filterSpanish = document.getElementById('filter-spanish');
    const filterFavorites = document.getElementById('filter-favorites');

    if (filterAll) filterAll.textContent = tr('filter.all', { count: total });
    if (filterSoundtrack) filterSoundtrack.textContent = tr('filter.soundtrack', { count: soundtrackCount });
    if (filterJazz) filterJazz.textContent = tr('filter.jazz', { count: jazzCount });
    if (filterSpanish) filterSpanish.textContent = tr('filter.spanish', { count: spanishCount });
    if (filterFavorites) filterFavorites.textContent = tr('filter.favorites');
    if (catalogSubtitle) catalogSubtitle.textContent = tr('section.catalogSub', { count: total });
  }

  /* ==========================================================================
     SISTEMA DE CONTADORES REALES: VISITAS GLOBALES Y PRESENCIA EN LÍNEA
     ========================================================================== */

  let lastKnownTotalVisits = parseInt(localStorage.getItem('tunein_total_visits') || '0', 10) || 0;

  function updateCounterWithPulse(element, value) {
    if (!element) return;
    element.textContent = value;
    element.classList.add('pulse-update');
    setTimeout(() => element.classList.remove('pulse-update'), 400);
  }

  function refreshVisitsUnitText() {
    if (!totalUnitEl) return;
    totalUnitEl.textContent = lastKnownTotalVisits === 1 ? tr('stats.totalOne') : tr('stats.totalMany');
    if (totalCounterEl && lastKnownTotalVisits > 0) {
      totalCounterEl.textContent = formatNumber(lastKnownTotalVisits);
    }
  }

  const API_VISITS_HIT = '/api/visits?action=hit';
  const API_VISITS_GET = '/api/visits';
  const FALLBACK_HIT = 'https://abacus.jasoncameron.dev/hit/tunein-cinema-jazz/visits';
  const FALLBACK_GET = 'https://abacus.jasoncameron.dev/get/tunein-cinema-jazz/visits';

  async function fetchRealVisits() {
    const alreadyCountedInSession = sessionStorage.getItem('tunein_visit_hit_done');
    const cacheBuster = `_t=${Date.now()}`;
    const targetUrl = alreadyCountedInSession
      ? `${API_VISITS_GET}?${cacheBuster}`
      : `${API_VISITS_HIT}&${cacheBuster}`;

    // Mostrar valor en caché inmediatamente mientras llega el dato actualizado de la nube
    if (lastKnownTotalVisits > 0 && totalCounterEl) {
      totalCounterEl.textContent = formatNumber(lastKnownTotalVisits);
    }

    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      if (response.ok) {
        const data = await response.json();
        const val = parseInt(data.value, 10);
        if (!isNaN(val) && val > 0) {
          lastKnownTotalVisits = val;
          sessionStorage.setItem('tunein_visit_hit_done', 'true');
          localStorage.setItem('tunein_total_visits', String(val));
          updateCounterWithPulse(totalCounterEl, formatNumber(val));
          refreshVisitsUnitText();
          return;
        }
      }
    } catch (err) {
      console.warn('[Stats] Fallo temporal en API propia de visitas:', err.message);
    }

    try {
      const fallbackUrl = alreadyCountedInSession ? FALLBACK_GET : FALLBACK_HIT;
      const response = await fetch(fallbackUrl, { method: 'GET', cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const val = parseInt(data.value, 10);
        if (!isNaN(val) && val > 0) {
          lastKnownTotalVisits = val;
          sessionStorage.setItem('tunein_visit_hit_done', 'true');
          localStorage.setItem('tunein_total_visits', String(val));
          updateCounterWithPulse(totalCounterEl, formatNumber(val));
          refreshVisitsUnitText();
          return;
        }
      }
    } catch (err) {
      console.warn('[Stats] Error en proveedor secundario:', err.message);
    }

    refreshVisitsUnitText();
  }

  fetchRealVisits();

  // --- SERVICIO DE PRESENCIA EN LÍNEA REAL ---
  const myTabId = 'tab_' + Math.random().toString(36).substring(2, 9);
  const activeTabs = new Map();
  activeTabs.set(myTabId, Date.now());
  let isActivelyListening = false;

  function updateOnlineUI() {
    const now = Date.now();
    for (const [id, lastSeen] of activeTabs.entries()) {
      if (now - lastSeen > 6000) activeTabs.delete(id);
    }

    const onlineCount = Math.max(1, activeTabs.size);
    if (onlineCounterEl) onlineCounterEl.textContent = onlineCount;
    if (onlineUnitEl) {
      if (isActivelyListening) {
        onlineUnitEl.textContent =
          onlineCount === 1
            ? tr('stats.onlineListenerOne')
            : tr('stats.onlineListenerMany', { count: onlineCount });
      } else {
        onlineUnitEl.textContent =
          onlineCount === 1
            ? tr('stats.onlineVisitorOne')
            : tr('stats.onlineVisitorMany', { count: onlineCount });
      }
    }
  }

  if (typeof BroadcastChannel !== 'undefined') {
    const presenceChannel = new BroadcastChannel('tunein_presence_channel');
    setInterval(() => {
      presenceChannel.postMessage({ type: 'HEARTBEAT', tabId: myTabId, timestamp: Date.now() });
      activeTabs.set(myTabId, Date.now());
      updateOnlineUI();
    }, 2500);

    presenceChannel.onmessage = (e) => {
      if (e.data && e.data.tabId) {
        activeTabs.set(e.data.tabId, Date.now());
        updateOnlineUI();
      }
    };

    window.addEventListener('beforeunload', () => {
      presenceChannel.postMessage({ type: 'BYE', tabId: myTabId });
    });
  }

  /* ==========================================================================
     SOPORTE PROGRESSIVE WEB APP (PWA) Y SERVICE WORKER
     ========================================================================== */

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => console.log('[PWA] Service Worker registrado:', reg.scope))
        .catch((err) => console.warn('[PWA] Error registrando Service Worker:', err));
    });
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installPwaBtn) installPwaBtn.style.display = 'inline-flex';
  });

  if (installPwaBtn) {
    installPwaBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installPwaBtn.style.display = 'none';
    });
  }

  window.addEventListener('appinstalled', () => {
    if (installPwaBtn) installPwaBtn.style.display = 'none';
  });

  /* ==========================================================================
     GESTIÓN DE FAVORITOS Y RENDERIZADO DE EMISORAS
     ========================================================================== */

  function toggleFavorite(stationId) {
    if (favorites.includes(stationId)) {
      favorites = favorites.filter((id) => id !== stationId);
    } else {
      favorites.push(stationId);
    }
    localStorage.setItem('tunein_favs', JSON.stringify(favorites));
    renderStations();
  }

  function getLocalizedKlaraSchedule() {
    if (typeof getRadioKlaraScheduleState !== 'function') return null;
    const base = getRadioKlaraScheduleState();
    return {
      isSoundtrack: base.isSoundtrack,
      currentGenre: base.isSoundtrack ? tr('klara.genreBso') : tr('klara.genreJazz'),
      badgeText: base.isSoundtrack ? tr('klara.liveBso') : tr('klara.liveJazz'),
      scheduleText: tr('klara.schedule')
    };
  }

  /**
   * Normaliza una ruta de activo (logo/icono) para que funcione desde / y desde /en/.
   * @param {string} assetPath
   * @returns {string}
   */
  function resolveAssetUrl(assetPath) {
    if (!assetPath) return '/assets/icons/icon-192.svg';
    if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('/')) return assetPath;
    return '/' + assetPath;
  }

  /**
   * Genera un texto alternativo descriptivo y orientado a SEO para el logo de cada emisora
   * (ej. "Logo de Radio Klara Valencia" en lugar de textos genéricos).
   * @param {Object} station
   * @returns {string}
   */
  function getStationLogoAlt(station) {
    if (!station) return '';
    const city = station.city && station.city !== 'Global' ? station.city : (station.country || '');
    return tr('alt.stationLogo', { name: station.name, city }).replace(/\s+/g, ' ').trim();
  }

  function createStationCardHtml(station, isCompact = false) {
    const isPlaying = player.currentStation && player.currentStation.id === station.id && player.state === 'PLAYING';
    const isBuffering = player.currentStation && player.currentStation.id === station.id && player.state === 'BUFFERING';
    const isFav = favorites.includes(station.id);

    let klaraScheduleHtml = '';
    let displayGenre = station.genre;
    if (station.id === 'radio-klara') {
      const scheduleState = getLocalizedKlaraSchedule();
      if (scheduleState) {
        displayGenre = scheduleState.currentGenre;
        klaraScheduleHtml = `
          <div class="klara-schedule-badge ${scheduleState.isSoundtrack ? 'is-live-bso' : 'is-scheduled'}" title="${scheduleState.scheduleText}">
            ${scheduleState.isSoundtrack ? '<span class="live-bso-dot"></span>' : '🕒'}
            <span>${scheduleState.badgeText}</span>
          </div>
        `;
      }
    }

    const is0NMovies = station.id === 'movies-on-radio';

    return `
      <article class="station-card ${isPlaying ? 'is-playing' : ''} ${isBuffering ? 'is-buffering' : ''}" data-id="${station.id}">
        <div class="station-card-media">
          <img src="${resolveAssetUrl(station.logo)}" alt="${getStationLogoAlt(station)}" class="station-logo" width="320" height="180" loading="lazy" />
          <div class="station-overlay">
            <button class="play-overlay-btn" aria-label="${tr('card.playAria', { name: station.name })}" data-action="play" data-id="${station.id}">
              ${isBuffering ? '<span class="mini-spinner"></span>' : isPlaying ? '❚❚' : '▶'}
            </button>
          </div>
          <button class="fav-btn ${isFav ? 'active' : ''}" aria-label="${tr('card.favAria')}" data-action="fav" data-id="${station.id}">
            ★
          </button>
          ${is0NMovies ? '<span class="soundtrack-lead-badge">★ 24/7 BSO</span>' : ''}
          ${station.isSpanish ? `<span class="spain-badge">${tr('card.spain')}</span>` : ''}
        </div>
        <div class="station-card-info">
          <div class="station-card-header">
            <h3 class="station-name">${station.name}</h3>
            ${isPlaying ? '<span class="equalizer-bars"><span class="bar"></span><span class="bar"></span><span class="bar"></span></span>' : ''}
          </div>
          <p class="station-dial">${station.dial}</p>
          <p class="station-genre-tag">${displayGenre}</p>
          ${klaraScheduleHtml}
          ${station.isAnalog ? `
            <button class="card-identify-btn" data-action="identify" data-id="${station.id}" title="${tr('card.identifyTitle')}">
              ${tr('card.identifyBtn')}
            </button>
          ` : ''}
          ${!isCompact ? `<p class="station-desc">${station.description}</p>` : ''}
          <a href="${getLang() === 'en' ? '/en/stations/' : '/emisoras/'}${station.id}.html" class="station-detail-link" data-action="detail">${tr('card.detailLink')}</a>
        </div>
      </article>
    `;
  }

  function getFilteredStations() {
    return STATIONS.filter((st) => {
      let matchesCat = true;
      if (currentCategory === 'jazz') {
        matchesCat = st.categories ? st.categories.includes('jazz') : st.category === 'jazz';
      } else if (currentCategory === 'soundtrack') {
        matchesCat = st.categories ? st.categories.includes('soundtrack') : st.category === 'soundtrack';
      } else if (currentCategory === 'spanish') {
        matchesCat = !!st.isSpanish;
      } else if (currentCategory === 'favorites') {
        matchesCat = favorites.includes(st.id);
      }

      let matchesSearch = true;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        matchesSearch =
          st.name.toLowerCase().includes(q) ||
          st.genre.toLowerCase().includes(q) ||
          st.dial.toLowerCase().includes(q) ||
          st.city.toLowerCase().includes(q) ||
          (st.country && st.country.toLowerCase().includes(q)) ||
          st.description.toLowerCase().includes(q);
      }

      return matchesCat && matchesSearch;
    });
  }

  function renderStations() {
    if (featuredRow) {
      const featuredList = STATIONS.filter((s) => s.isFeatured);
      featuredRow.innerHTML = featuredList.map((s) => createStationCardHtml(s, true)).join('');
    }

    if (stationsGrid) {
      const filtered = getFilteredStations();
      if (filtered.length === 0) {
        stationsGrid.innerHTML = `
          <div class="empty-state">
            <p class="empty-icon">📻</p>
            <h3>${tr('card.emptyTitle')}</h3>
            <p>${tr('card.emptyDesc')}</p>
          </div>
        `;
      } else if (currentCategory === 'all' && searchQuery.trim() === '') {
        let groupsHtml = '';
        if (typeof STATION_GROUPS !== 'undefined') {
          STATION_GROUPS.forEach((grp) => {
            const grpStations = STATIONS.filter((s) => s.group === grp.id);
            if (grpStations.length > 0) {
              const titleKey = grp.id === 'soundtrack' ? 'group.soundtrackTitle' : 'group.jazzTitle';
              const subKey = grp.id === 'soundtrack' ? 'group.soundtrackSub' : 'group.jazzSub';
              groupsHtml += `
                <div class="group-section-wrapper" id="group-${grp.id}">
                  <div class="group-header">
                    <div class="group-title-wrap">
                      <h3 class="group-title">${tr(titleKey)}</h3>
                      <p class="group-subtitle">${tr(subKey)}</p>
                    </div>
                    <span class="group-counter-pill">${tr('group.stationsCount', { count: grpStations.length })}</span>
                  </div>
                  <div class="group-grid">
                    ${grpStations.map((s) => createStationCardHtml(s, false)).join('')}
                  </div>
                </div>
              `;
            }
          });
        }
        stationsGrid.innerHTML =
          groupsHtml ||
          `<div class="filtered-results-grid">${filtered.map((s) => createStationCardHtml(s, false)).join('')}</div>`;
      } else {
        stationsGrid.innerHTML = `
          <div class="filtered-results-grid">
            ${filtered.map((s) => createStationCardHtml(s, false)).join('')}
          </div>
        `;
      }
    }
  }

  function updatePlayerUI(station) {
    if (!station) return;
    currentStationTitle.textContent = station.name;

    let dialText = `${station.dial} · ${station.country}`;
    let genreText = station.genre;

    if (station.id === 'radio-klara') {
      const schedule = getLocalizedKlaraSchedule();
      if (schedule) {
        dialText = `${station.dial} · ${schedule.scheduleText}`;
        genreText = schedule.currentGenre;
      }
    }

    currentStationDial.textContent = dialText;
    currentStationLogo.src = resolveAssetUrl(station.logo);
    currentStationLogo.alt = getStationLogoAlt(station);
    if (activeStationPill) activeStationPill.textContent = genreText;

    if (npAlbumArt && (!player.state || player.state !== 'PLAYING')) {
      npAlbumArt.src = resolveAssetUrl(station.logo);
      npAlbumArt.alt = getStationLogoAlt(station);
    }
    if (npStationSource) {
      npStationSource.textContent = `${station.name} (${station.dial})`;
    }
    if (npSongTitle && (!player.state || player.state !== 'PLAYING')) {
      npSongTitle.textContent = `${station.name} · ${genreText}`;
      applyRealMetaRows('', '');
    }

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: station.name,
        artist: genreText,
        album: `TuneIn Cinema & Jazz (${station.dial})`,
        artwork: [
          { src: station.logo, sizes: '320x180', type: 'image/svg+xml' },
          { src: 'assets/icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' }
        ]
      });
    }
  }

  function refreshPlayerStatusBadge() {
    if (!liveBadge) return;
    const state = player.state;
    if (state === 'PLAYING') {
      liveBadge.textContent = tr('player.live');
      liveBadge.className = 'status-badge is-live';
    } else if (state === 'BUFFERING') {
      liveBadge.textContent = tr('player.buffering');
      liveBadge.className = 'status-badge is-buffering';
    } else if (state === 'ERROR') {
      liveBadge.textContent = tr('player.error');
      liveBadge.className = 'status-badge is-error';
    } else {
      liveBadge.textContent = tr('player.paused');
      liveBadge.className = 'status-badge is-paused';
    }
  }

  /* ==========================================================================
     SISTEMA DE METADATOS EN TIEMPO REAL VÍA PROXY (/api/now-playing)
     Cancela peticiones al cambiar de emisora y oculta filas sin datos reales
     ========================================================================== */

  let metadataPollTimer = null;
  let autoAcousticTimer = null;
  let autoAcousticRescanTimer = null;
  let metadataAbortController = null;
  const itunesMetadataCache = new Map();

  /**
   * Consulta Apple iTunes Search API para enriquecer con carátula HD y metadatos reales.
   * @param {string} query
   * @param {AbortSignal|null} signal
   */
  async function fetchItunesEnrichment(query, signal = null) {
    if (!query || query.trim().length < 3) return null;
    const cleanQuery = query.trim();
    if (itunesMetadataCache.has(cleanQuery)) {
      return itunesMetadataCache.get(cleanQuery);
    }

    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&entity=song&limit=1`;
      const response = await fetch(url, signal ? { signal } : undefined);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.resultCount > 0 && data.results && data.results[0]) {
        const item = data.results[0];
        let hdCover = item.artworkUrl100 || '';
        if (hdCover) {
          hdCover = hdCover.replace('100x100bb', '600x600bb');
        }
        const enriched = {
          song: cleanRealMeta(item.trackName),
          artist: cleanRealMeta(item.artistName),
          album: cleanRealMeta(item.collectionName),
          artwork: hdCover
        };
        itunesMetadataCache.set(cleanQuery, enriched);
        return enriched;
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        console.warn('[iTunes API] Error en enriquecimiento:', err.message);
      }
    }
    return null;
  }

  /**
   * Obtiene los metadatos en vivo a través del proxy serverless /api/now-playing
   * evitando por completo los bloqueos CORS del navegador.
   * @param {Object} station
   * @param {AbortSignal|null} signal
   * @returns {Promise<{ song: string, composer: string, album: string, artwork: string } | null>}
   */
  async function fetchStationMetadata(station, signal = null) {
    if (!station || !station.nowPlayingApi) return null;

    try {
      const proxyUrl = `/api/now-playing?url=${encodeURIComponent(station.nowPlayingApi)}&type=${encodeURIComponent(station.metadataType || 'icecast')}`;
      const res = await fetch(proxyUrl, {
        cache: 'no-store',
        signal: signal || undefined
      });
      if (!res.ok) return null;

      const data = await res.json();
      if (!data || !data.hasRealMetadata || !data.song) {
        return null;
      }

      let song = cleanRealMeta(data.song);
      let composer = cleanRealMeta(data.composer);
      let album = cleanRealMeta(data.album);
      let artwork = data.artwork || '';

      if (!song) return null;

      // Enriquecer carátula HD o álbum real vía iTunes solo si faltan
      if (!artwork || !album) {
        const searchTerms = composer ? `${composer} ${song}` : song;
        const itunesData = await fetchItunesEnrichment(searchTerms, signal);
        if (itunesData) {
          if (!artwork && itunesData.artwork) artwork = itunesData.artwork;
          if (!album && itunesData.album) album = itunesData.album;
          if (!composer && itunesData.artist) composer = itunesData.artist;
        }
      }

      return {
        song,
        composer,
        album,
        artwork: artwork || station.logo
      };
    } catch (error) {
      if (error && error.name !== 'AbortError') {
        console.warn(`[Now Playing Proxy] Error consultando metadatos para ${station.name}:`, error.message);
      }
      return null;
    }
  }

  /**
   * Actualiza el banner con metadatos reales de la canción en emisión.
   * Oculta automáticamente Compositor y/o Álbum si no son datos reales.
   * @param {Object} meta
   * @param {Object} station
   */
  function displayNowPlayingMetadata(meta, station) {
    if (!nowPlayingBanner) return;
    if (!meta || !cleanRealMeta(meta.song)) {
      applyRealMetaRows('', '');
      return;
    }

    nowPlayingBanner.style.display = 'block';

    const song = cleanRealMeta(meta.song);
    const composer = cleanRealMeta(meta.composer);
    const album = cleanRealMeta(meta.album);

    if (npSongTitle) npSongTitle.textContent = song;
    if (npStationSource) npStationSource.textContent = station.name;
    if (npBadgeText) npBadgeText.textContent = tr('np.badgeLive');
    if (npLiveTag) npLiveTag.textContent = tr('player.live');

    // Mostrar solo filas reales (ocultar las que no devuelvan datos reales)
    applyRealMetaRows(composer, album);
    if (npEpgDetails) npEpgDetails.style.display = 'none';
    if (npSearchContainer) npSearchContainer.style.display = 'flex';

    if (npAlbumArt) {
      const hasCustomArtwork = meta.artwork && meta.artwork !== station.logo;
      npAlbumArt.src = resolveAssetUrl(meta.artwork || station.logo);
      npAlbumArt.alt = hasCustomArtwork
        ? tr('alt.trackCover', { song: composer ? `${song} (${composer})` : song, station: station.name })
        : getStationLogoAlt(station);
      npAlbumArt.onerror = () => {
        npAlbumArt.src = resolveAssetUrl(station.logo);
        npAlbumArt.alt = getStationLogoAlt(station);
      };
    }

    if (currentStationDial) {
      currentStationDial.textContent = composer ? `${composer} · ${song}` : song;
    }

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song,
        artist: composer ? `${composer} · ${station.name}` : station.name,
        album: album || station.name,
        artwork: [
          { src: meta.artwork || station.logo, sizes: '512x512', type: 'image/jpeg' },
          { src: station.logo, sizes: '320x180', type: 'image/svg+xml' }
        ]
      });
    }
  }

  /**
   * Muestra la ficha EPG para emisoras analógicas (ocultando filas de compositor/álbum).
   */
  function displayAnalogEpgSchedule(epg, station) {
    if (!nowPlayingBanner || !epg) return;

    nowPlayingBanner.style.display = 'block';

    if (npSongTitle) npSongTitle.textContent = epg.title;
    if (npStationSource) npStationSource.textContent = `${station.name} (${station.dial})`;
    if (npBadgeText) npBadgeText.textContent = tr('np.badgeOnAir');
    if (npLiveTag) npLiveTag.textContent = 'FM DIRECT';

    // Ocultar por completo compositor y álbum cuando solo hay EPG
    applyRealMetaRows('', '');
    if (npEpgDetails) npEpgDetails.style.display = 'flex';
    if (npSearchContainer) npSearchContainer.style.display = 'flex';
    if (ahaShazamBox) ahaShazamBox.style.display = 'block';

    if (npEpgPresenter) npEpgPresenter.textContent = `🎙️ ${epg.presenter}`;
    if (npEpgTimeslot) npEpgTimeslot.textContent = `🕒 ${epg.timeSlot} (${tr('np.epgSpainTime')})`;
    if (npEpgGenre) npEpgGenre.textContent = epg.genre;
    if (npEpgDesc) npEpgDesc.textContent = epg.description;

    if (npEpgSourceTag) {
      if (epg.source === 'web') {
        npEpgSourceTag.textContent = epg.sourceLabel || tr('np.epgWebSource');
        npEpgSourceTag.className = 'np-epg-source-tag source-web';
      } else {
        npEpgSourceTag.textContent = epg.sourceLabel || tr('np.epgOfficialSource');
        npEpgSourceTag.className = 'np-epg-source-tag source-epg';
      }
    }

    if (npEpgLink) {
      npEpgLink.href = epg.playlistUrl || station.website || '#';
      npEpgLink.style.display = 'inline-flex';
    }

    if (npAlbumArt) {
      npAlbumArt.src = resolveAssetUrl(station.logo);
      npAlbumArt.alt = getStationLogoAlt(station);
    }

    if (currentStationDial) {
      currentStationDial.textContent = `${station.name} · ${epg.title} (${epg.timeSlot})`;
    }

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: epg.title,
        artist: `${epg.presenter} · ${station.name}`,
        album: epg.genre,
        artwork: [
          { src: station.logo, sizes: '320x180', type: 'image/svg+xml' },
          { src: 'assets/icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' }
        ]
      });
    }
  }

  /**
   * Reconocimiento acústico automático vía stream (NUNCA activa el micrófono).
   */
  async function triggerAutoAcousticScan(station) {
    if (!station || !player || player.state !== 'PLAYING') return;
    if (!player.currentStation || player.currentStation.id !== station.id) return;
    if (typeof ahaShazamIdentifier === 'undefined' || ahaShazamIdentifier.isRecording) return;

    if (ahaStatusIndicator) {
      ahaStatusIndicator.style.display = 'flex';
      if (ahaStatusText) ahaStatusText.textContent = tr('aha.statusAutoStart');
    }
    if (ahaListenBtn) {
      ahaListenBtn.classList.add('is-listening');
      if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnAutoIdentifying');
    }

    try {
      const result = await ahaShazamIdentifier.identifyPlayingMusic({
        isAutomatic: true,
        station,
        onProgress: (progress) => {
          const { state, message, progress: secs } = progress;
          if (ahaStatusText) ahaStatusText.textContent = message;
          if (state === 'LISTENING' && ahaBtnText) {
            ahaBtnText.textContent = tr('aha.btnAutoListening', { secs });
          } else if (state === 'ANALYZING' && ahaBtnText) {
            ahaBtnText.textContent = tr('aha.btnAnalyzing');
          }
        }
      });

      if (ahaListenBtn) {
        ahaListenBtn.classList.remove('is-listening');
        if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnIdle');
      }

      if (result && result.song && player.currentStation && player.currentStation.id === station.id) {
        let finalArtwork = result.artwork;
        let finalAlbum = cleanRealMeta(result.album);
        const finalComposer = cleanRealMeta(result.composer);

        if (!finalArtwork || finalArtwork.includes('default') || !finalAlbum) {
          const enrichment = await fetchItunesEnrichment(`${finalComposer} ${result.song}`);
          if (enrichment) {
            if (!finalArtwork && enrichment.artwork) finalArtwork = enrichment.artwork;
            if (!finalAlbum && enrichment.album) finalAlbum = enrichment.album;
          }
        }

        if (npSongTitle) npSongTitle.textContent = result.song;
        if (npBadgeText) npBadgeText.textContent = tr('np.badgeAutoIdentified');
        applyRealMetaRows(finalComposer, finalAlbum);
        if (npEpgDetails) npEpgDetails.style.display = 'none';

        if (npAlbumArt) {
          npAlbumArt.src = finalArtwork || station.logo;
          npAlbumArt.alt = finalComposer ? `${result.song} - ${finalComposer}` : result.song;
        }

        if (currentStationDial) {
          currentStationDial.textContent = finalComposer ? `${finalComposer} · ${result.song}` : result.song;
        }

        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: result.song,
            artist: finalComposer ? `${finalComposer} · ${station.name}` : station.name,
            album: finalAlbum || station.name,
            artwork: [
              { src: finalArtwork || station.logo, sizes: '512x512', type: 'image/jpeg' },
              { src: station.logo, sizes: '320x180', type: 'image/svg+xml' }
            ]
          });
        }

        if (ahaStatusIndicator) {
          ahaStatusIndicator.innerHTML = `<span>${tr('aha.statusAutoSuccess', {
            song: result.song,
            composer: finalComposer ? ` (${finalComposer})` : ''
          })}</span>`;
          setTimeout(() => {
            if (ahaStatusIndicator && !ahaShazamIdentifier.isRecording) {
              ahaStatusIndicator.style.display = 'none';
            }
          }, 7000);
        }

        saveSongToHistory({
          song: result.song,
          composer: finalComposer,
          album: finalAlbum,
          artwork: finalArtwork || station.logo
        });

        clearTimeout(autoAcousticRescanTimer);
        autoAcousticRescanTimer = setTimeout(() => {
          if (player.state === 'PLAYING' && player.currentStation && player.currentStation.id === station.id) {
            triggerAutoAcousticScan(station);
          }
        }, 150000);
      } else {
        if (ahaStatusIndicator) {
          setTimeout(() => {
            if (ahaStatusIndicator && !ahaShazamIdentifier.isRecording) {
              ahaStatusIndicator.style.display = 'none';
            }
          }, 3500);
        }
        clearTimeout(autoAcousticRescanTimer);
        autoAcousticRescanTimer = setTimeout(() => {
          if (player.state === 'PLAYING' && player.currentStation && player.currentStation.id === station.id) {
            triggerAutoAcousticScan(station);
          }
        }, 50000);
      }
    } catch (e) {
      console.warn('[AutoAcoustic] Error en reconocimiento automático:', e);
      if (ahaListenBtn) {
        ahaListenBtn.classList.remove('is-listening');
        if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnIdle');
      }
    }
  }

  /**
   * Inicia el ciclo de metadatos o EPG para la emisora activa,
   * abortando primero cualquier petición anterior pendiente.
   * @param {Object} station
   */
  async function startNowPlayingEngine(station) {
    stopNowPlayingEngine();
    if (!station) return;

    metadataAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const signal = metadataAbortController ? metadataAbortController.signal : null;

    if (nowPlayingBanner) nowPlayingBanner.style.display = 'block';
    if (npAlbumArt) {
      npAlbumArt.src = resolveAssetUrl(station.logo);
      npAlbumArt.alt = getStationLogoAlt(station);
    }
    if (npStationSource) {
      npStationSource.textContent = `${station.name} (${station.dial})`;
    }
    // Ocultar siempre Compositor y Álbum hasta tener datos reales verificados
    applyRealMetaRows('', '');

    // 1. Emisoras Analógicas / EPG
    if (station.isAnalog || station.hasEpgSchedule) {
      if (typeof analogEpgService !== 'undefined') {
        const immediateEpg = analogEpgService.getScheduleForStation(station.id);
        if (immediateEpg) displayAnalogEpgSchedule(immediateEpg, station);

        analogEpgService
          .fetchWebSchedule(station)
          .then((webSchedule) => {
            if (signal && signal.aborted) return;
            if (webSchedule && player.currentStation && player.currentStation.id === station.id) {
              displayAnalogEpgSchedule(webSchedule, station);
            }
          })
          .catch((err) => console.warn('[Web Schedule] Fallback a EPG:', err));

        clearTimeout(autoAcousticTimer);
        autoAcousticTimer = setTimeout(() => triggerAutoAcousticScan(station), 3500);

        metadataPollTimer = setInterval(async () => {
          if (player.state === 'PLAYING' && player.currentStation && player.currentStation.id === station.id) {
            const updatedSchedule = await analogEpgService.fetchWebSchedule(station);
            if (updatedSchedule && (!signal || !signal.aborted)) {
              displayAnalogEpgSchedule(updatedSchedule, station);
            }
          } else {
            stopNowPlayingEngine();
          }
        }, 60000);
        return;
      }
    }

    // 2. Emisoras Digitales con API de metadatos vía Proxy (/api/now-playing)
    if (station.hasLiveMetadata) {
      if (npSongTitle) npSongTitle.textContent = `${station.name} · ${station.genre}`;
      if (npBadgeText) npBadgeText.textContent = tr('np.badgeDirect');
      if (npEpgDetails) npEpgDetails.style.display = 'none';

      const meta = await fetchStationMetadata(station, signal);
      if (signal && signal.aborted) return;

      if (meta && meta.song) {
        displayNowPlayingMetadata(meta, station);
      } else {
        applyRealMetaRows('', '');
        clearTimeout(autoAcousticTimer);
        autoAcousticTimer = setTimeout(() => triggerAutoAcousticScan(station), 3500);
      }

      metadataPollTimer = setInterval(async () => {
        if (player.state === 'PLAYING' && player.currentStation && player.currentStation.id === station.id) {
          const updatedMeta = await fetchStationMetadata(station, signal);
          if (updatedMeta && updatedMeta.song && (!signal || !signal.aborted)) {
            displayNowPlayingMetadata(updatedMeta, station);
          }
        } else {
          stopNowPlayingEngine();
        }
      }, 12000);
      return;
    }

    // 3. Emisoras sin API de metadatos: ocultar compositor/álbum y activar auto-escaneo por stream
    if (npSongTitle) npSongTitle.textContent = `${station.name} (${station.dial})`;
    if (npStationSource) npStationSource.textContent = station.name;
    if (npBadgeText) npBadgeText.textContent = tr('np.badgeDirect');
    applyRealMetaRows('', '');
    if (npEpgDetails) npEpgDetails.style.display = 'none';
    if (npAlbumArt) npAlbumArt.src = station.logo;
    if (ahaShazamBox) ahaShazamBox.style.display = 'block';
    if (npSearchContainer) npSearchContainer.style.display = 'flex';

    clearTimeout(autoAcousticTimer);
    autoAcousticTimer = setTimeout(() => triggerAutoAcousticScan(station), 3500);
  }

  /**
   * Detiene temporizadores y aborta peticiones de metadatos/identificación pendientes.
   * NOTA: NUNCA toca ni resetea el Temporizador de Apagado (Sleep Timer).
   */
  function stopNowPlayingEngine() {
    if (metadataAbortController) {
      try {
        metadataAbortController.abort();
      } catch {}
      metadataAbortController = null;
    }
    if (metadataPollTimer) {
      clearInterval(metadataPollTimer);
      metadataPollTimer = null;
    }
    if (autoAcousticTimer) {
      clearTimeout(autoAcousticTimer);
      autoAcousticTimer = null;
    }
    if (autoAcousticRescanTimer) {
      clearTimeout(autoAcousticRescanTimer);
      autoAcousticRescanTimer = null;
    }
    if (typeof ahaShazamIdentifier !== 'undefined' && ahaShazamIdentifier.isRecording) {
      ahaShazamIdentifier.cancel();
      if (ahaListenBtn) ahaListenBtn.classList.remove('is-listening');
      if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnIdle');
    }
  }

  /* ==========================================================================
     BUSCADOR MANUAL INTERACTIVO DE CANCIONES
     ========================================================================== */

  if (npSearchForm) {
    npSearchForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const query = npSearchInput.value.trim();
      if (!query || query.length < 2) return;

      if (npSearchBtn) {
        npSearchBtn.disabled = true;
        npSearchBtn.innerHTML = `<span>${tr('manual.btnLoading')}</span>`;
      }

      if (npSearchResults) {
        npSearchResults.style.display = 'grid';
        npSearchResults.innerHTML = `<div class="np-search-empty">${tr('manual.searching')}</div>`;
      }

      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=6`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.resultCount > 0 && data.results && data.results.length > 0) {
          npSearchResults.innerHTML = data.results
            .map((item) => {
              const hdArt = (item.artworkUrl100 || '').replace('100x100bb', '600x600bb');
              const albumText = cleanRealMeta(item.collectionName);
              return `
                <div class="np-result-card" 
                     data-song="${encodeURIComponent(item.trackName || '')}" 
                     data-artist="${encodeURIComponent(item.artistName || '')}" 
                     data-album="${encodeURIComponent(albumText)}" 
                     data-art="${encodeURIComponent(hdArt)}">
                  <img src="${item.artworkUrl100 || 'assets/icons/icon-192.svg'}" alt="${item.trackName}" class="np-result-thumb" loading="lazy" />
                  <div class="np-result-details">
                    <span class="np-result-song">${item.trackName}</span>
                    <span class="np-result-artist">🎼 ${item.artistName}</span>
                    ${albumText ? `<span class="np-result-album">🎬 ${albumText}</span>` : ''}
                  </div>
                  <span class="np-result-select-tag">${tr('manual.selectTag')}</span>
                </div>
              `;
            })
            .join('');
        } else {
          npSearchResults.innerHTML = `<div class="np-search-empty">${tr('manual.noResults')}</div>`;
        }
      } catch (err) {
        console.warn('[Buscador Now Playing] Error:', err);
        if (npSearchResults) {
          npSearchResults.innerHTML = `<div class="np-search-empty">${tr('manual.error')}</div>`;
        }
      } finally {
        if (npSearchBtn) {
          npSearchBtn.disabled = false;
          npSearchBtn.innerHTML = `<span>${tr('manual.btn')}</span>`;
        }
      }
    });

    if (npSearchResults) {
      npSearchResults.addEventListener('click', (e) => {
        const card = e.target.closest('.np-result-card');
        if (!card) return;

        const song = decodeURIComponent(card.getAttribute('data-song') || '');
        const artist = decodeURIComponent(card.getAttribute('data-artist') || '');
        const album = decodeURIComponent(card.getAttribute('data-album') || '');
        const art = decodeURIComponent(card.getAttribute('data-art') || '');

        if (npSongTitle) npSongTitle.textContent = song;
        if (npBadgeText) npBadgeText.textContent = tr('np.badgeIdentified');
        applyRealMetaRows(artist, album);
        if (npEpgDetails) npEpgDetails.style.display = 'none';

        if (npAlbumArt && art) {
          npAlbumArt.src = art;
          npAlbumArt.alt = `${song} (${artist})`;
        }

        if (currentStationDial) {
          currentStationDial.textContent = artist ? `${artist} · ${song}` : song;
        }

        if ('mediaSession' in navigator && player.currentStation) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: song,
            artist: artist ? `${artist} · ${player.currentStation.name}` : player.currentStation.name,
            album: album || player.currentStation.name,
            artwork: [
              { src: art || player.currentStation.logo, sizes: '512x512', type: 'image/jpeg' },
              { src: player.currentStation.logo, sizes: '320x180', type: 'image/svg+xml' }
            ]
          });
        }

        saveSongToHistory({ song, composer: artist, album, artwork: art });

        npSearchResults.style.display = 'none';
        if (npSearchInput) npSearchInput.value = '';
      });
    }

    document.querySelectorAll('.np-quick-tag').forEach((tag) => {
      tag.addEventListener('click', (e) => {
        e.preventDefault();
        const q = tag.getAttribute('data-query');
        if (npSearchInput && q) {
          npSearchInput.value = q;
          npSearchForm.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      });
    });

    const headerIdentifyBtn = document.getElementById('header-identify-btn');
    if (headerIdentifyBtn) {
      headerIdentifyBtn.addEventListener('click', () => {
        if (nowPlayingBanner) {
          nowPlayingBanner.style.display = 'block';
          nowPlayingBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (npSearchInput) {
          npSearchInput.focus();
          npSearchInput.classList.add('flash-highlight');
          setTimeout(() => npSearchInput.classList.remove('flash-highlight'), 1200);
        }
      });
    }
  }

  /* ==========================================================================
     RECONOCEDOR ACÚSTICO MANUAL TIPO AHA MUSIC & SHAZAM
     ========================================================================== */

  if (ahaListenBtn) {
    ahaListenBtn.addEventListener('click', async () => {
      if (typeof ahaShazamIdentifier === 'undefined') {
        alert(tr('aha.alertUnavailable'));
        return;
      }

      if (ahaShazamIdentifier.isRecording) {
        ahaShazamIdentifier.cancel();
        ahaListenBtn.classList.remove('is-listening');
        if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnIdle');
        if (ahaStatusIndicator) ahaStatusIndicator.style.display = 'none';
        return;
      }

      ahaListenBtn.classList.add('is-listening');
      if (ahaStatusIndicator) {
        ahaStatusIndicator.style.display = 'flex';
        ahaStatusIndicator.innerHTML = `<span class="aha-spinner"></span><span id="aha-status-text"></span>`;
      }

      const currentStation = player.currentStation;

      await ahaShazamIdentifier.identifyPlayingMusic({
        isAutomatic: false,
        station: currentStation,
        onProgress: (progress) => {
          const { state, message, progress: secs, result } = progress;
          const statusTextEl = document.getElementById('aha-status-text');
          if (statusTextEl) statusTextEl.textContent = message;

          if (state === 'LISTENING') {
            if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnListening', { secs });
          } else if (state === 'ANALYZING') {
            if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnAnalyzing');
          } else if (state === 'SUCCESS' && result) {
            ahaListenBtn.classList.remove('is-listening');
            if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnIdle');

            const realComposer = cleanRealMeta(result.composer);
            const realAlbum = cleanRealMeta(result.album);

            if (ahaStatusIndicator) {
              ahaStatusIndicator.innerHTML = `<span>${tr('aha.statusSuccess', {
                song: result.song,
                composer: realComposer ? ` (${realComposer})` : ''
              })}</span>`;
              setTimeout(() => {
                if (ahaStatusIndicator && !ahaShazamIdentifier.isRecording) {
                  ahaStatusIndicator.style.display = 'none';
                }
              }, 7000);
            }

            if (npSongTitle) npSongTitle.textContent = result.song;
            if (npBadgeText) npBadgeText.textContent = tr('np.badgeShazam');
            applyRealMetaRows(realComposer, realAlbum);
            if (npEpgDetails) npEpgDetails.style.display = 'none';

            if (result.artwork && npAlbumArt) {
              npAlbumArt.src = result.artwork;
              npAlbumArt.alt = realComposer ? `${result.song} - ${realComposer}` : result.song;
            }

            if (currentStationDial) {
              currentStationDial.textContent = realComposer ? `${realComposer} · ${result.song}` : result.song;
            }

            if ('mediaSession' in navigator && player.currentStation) {
              navigator.mediaSession.metadata = new MediaMetadata({
                title: result.song,
                artist: realComposer ? `${realComposer} · ${player.currentStation.name}` : player.currentStation.name,
                album: realAlbum || player.currentStation.name,
                artwork: [
                  { src: result.artwork || player.currentStation.logo, sizes: '512x512', type: 'image/jpeg' },
                  { src: player.currentStation.logo, sizes: '320x180', type: 'image/svg+xml' }
                ]
              });
            }

            saveSongToHistory({
              song: result.song,
              composer: realComposer,
              album: realAlbum,
              artwork: result.artwork || (player.currentStation ? player.currentStation.logo : '')
            });
          } else if (state === 'NOT_FOUND' || state === 'ERROR') {
            ahaListenBtn.classList.remove('is-listening');
            if (ahaBtnText) ahaBtnText.textContent = tr('aha.btnIdle');
            setTimeout(() => {
              if (ahaStatusIndicator && !ahaShazamIdentifier.isRecording) {
                ahaStatusIndicator.style.display = 'none';
              }
            }, 6000);
          }
        }
      });
    });
  }

  /* ==========================================================================
     BOTÓN PARA REFRESCAR PROGRAMACIÓN WEB DE LA EMISORA
     ========================================================================== */

  if (npRefreshWebBtn) {
    npRefreshWebBtn.addEventListener('click', async () => {
      const activeStation = player.currentStation;
      if (!activeStation) return;

      npRefreshWebBtn.classList.add('is-loading');
      npRefreshWebBtn.innerHTML = `<span>${tr('np.epgRefreshing')}</span>`;

      try {
        if (typeof analogEpgService !== 'undefined') {
          const schedule = await analogEpgService.fetchWebSchedule(activeStation);
          if (schedule) displayAnalogEpgSchedule(schedule, activeStation);
        }
      } catch (err) {
        console.warn('[Web Refresh] Error actualizando desde la web:', err);
      } finally {
        npRefreshWebBtn.classList.remove('is-loading');
        npRefreshWebBtn.innerHTML = `<span>${tr('np.epgRefresh')}</span>`;
      }
    });
  }

  /* ==========================================================================
     BOTÓN "COMPARTIR LO QUE SUENA" (WEB SHARE API + COPIA AL PORTAPAPELES)
     ========================================================================== */

  let shareResetTimer = null;

  if (npShareBtn) {
    npShareBtn.addEventListener('click', async () => {
      const activeStation = player.currentStation || STATIONS[0];
      if (!activeStation) return;

      // Construir URL directa con ancla de emisora respetando el idioma actual (/ o /en/)
      const langPrefix = getLang() === 'en' ? '/en/' : '/';
      const shareUrl = `${window.location.origin}${langPrefix}#${activeStation.id}`;

      // Incluir título y compositor reales solo si difieren del nombre genérico de la emisora
      const rawTitle = (npSongTitle ? npSongTitle.textContent : '').trim();
      const hasComposer =
        npComposerWrap &&
        npComposerWrap.style.display !== 'none' &&
        npComposerName &&
        npComposerName.textContent.trim();
      const composerText = hasComposer ? npComposerName.textContent.trim() : '';

      const isGenericTitle =
        !rawTitle ||
        rawTitle.toLowerCase().includes(activeStation.name.toLowerCase()) ||
        rawTitle.toLowerCase().includes('sintoniz');

      let shareText = '';
      if (!isGenericTitle) {
        const trackLabel = composerText && !rawTitle.includes(composerText)
          ? `${rawTitle} — ${composerText}`
          : rawTitle;
        shareText = tr('np.shareTextTrack', { track: trackLabel, station: activeStation.name });
      } else {
        shareText = tr('np.shareTextStation', { station: activeStation.name });
      }

      // 1. Intentar Web Share API nativa (móviles Android/iOS, WhatsApp, Telegram, X)
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: `${activeStation.name} — TuneIn Cinema & Jazz`,
            text: shareText,
            url: shareUrl
          });
          return;
        } catch (err) {
          // Si el usuario cancela el diálogo nativo, no sobrescribir el portapapeles
          if (err && err.name === 'AbortError') return;
        }
      }

      // 2. Fallback en escritorio: copiar texto + enlace al portapapeles
      const payload = `${shareText} ${shareUrl}`;
      let copied = false;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(payload);
          copied = true;
        } catch (_) {}
      }
      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          copied = document.execCommand('copy');
        } catch (_) {}
        document.body.removeChild(ta);
      }

      if (copied && npShareBtnText) {
        npShareBtn.classList.add('is-copied');
        npShareBtnText.textContent = tr('np.shareCopied');
        clearTimeout(shareResetTimer);
        shareResetTimer = setTimeout(() => {
          npShareBtn.classList.remove('is-copied');
          npShareBtnText.textContent = tr('np.shareBtn');
        }, 2500);
      }
    });
  }

  /* ==========================================================================
     EVENTOS DEL MOTOR DE AUDIO Y CONTROLES DEL REPRODUCTOR
     ========================================================================== */

  // Al cambiar de emisora, abortar inmediatamente las consultas de metadatos previas
  // (El Temporizador de Apagado NO se altera ni se resetea)
  player.on('stationChange', (station) => {
    stopNowPlayingEngine();
    updatePlayerUI(station);
  });

  player.on('stateChange', ({ state, station }) => {
    if (station) updatePlayerUI(station);

    if (state === 'PLAYING') {
      isActivelyListening = true;
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'inline-block';
      spinnerIcon.style.display = 'none';
      if (visualizerContainer) visualizerContainer.classList.add('animating');
      startNowPlayingEngine(station);
    } else if (state === 'BUFFERING') {
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'none';
      spinnerIcon.style.display = 'inline-block';
      if (visualizerContainer) visualizerContainer.classList.remove('animating');
    } else if (state === 'PAUSED' || state === 'IDLE') {
      isActivelyListening = false;
      playIcon.style.display = 'inline-block';
      pauseIcon.style.display = 'none';
      spinnerIcon.style.display = 'none';
      if (visualizerContainer) visualizerContainer.classList.remove('animating');
      stopNowPlayingEngine();
    } else if (state === 'ERROR') {
      isActivelyListening = false;
      playIcon.style.display = 'inline-block';
      pauseIcon.style.display = 'none';
      spinnerIcon.style.display = 'none';
      if (visualizerContainer) visualizerContainer.classList.remove('animating');
      stopNowPlayingEngine();
    }

    refreshPlayerStatusBadge();
    updateOnlineUI();
    renderStations();
  });

  player.on('error', ({ message }) => {
    console.error('[TuneIn App] Error de streaming:', message);
  });

  document.body.addEventListener('click', (e) => {
    // Permitir navegación normal al hacer clic en los enlaces a la ficha de emisora
    if (e.target.closest('a.station-detail-link')) return;

    const playBtn = e.target.closest('[data-action="play"]');
    const favBtn = e.target.closest('[data-action="fav"]');
    const identifyBtn = e.target.closest('[data-action="identify"]');
    const card = e.target.closest('.station-card');

    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.getAttribute('data-id'));
      return;
    }

    if (identifyBtn) {
      e.stopPropagation();
      const station = STATIONS.find((s) => s.id === identifyBtn.getAttribute('data-id'));
      if (station) {
        player.playStation(station);
        if (nowPlayingBanner) {
          nowPlayingBanner.style.display = 'block';
          nowPlayingBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (npSearchInput) {
          npSearchInput.focus();
          npSearchInput.classList.add('flash-highlight');
          setTimeout(() => npSearchInput.classList.remove('flash-highlight'), 1200);
        }
      }
      return;
    }

    if (playBtn || card) {
      const targetId =
        (playBtn ? playBtn.getAttribute('data-id') : null) ||
        (card ? card.getAttribute('data-id') : null);
      if (targetId) {
        const station = STATIONS.find((s) => s.id === targetId);
        if (station) {
          if (player.currentStation && player.currentStation.id === station.id) {
            player.togglePlay();
          } else {
            player.playStation(station);
          }
        }
      }
    }
  });

  playPauseBtn.addEventListener('click', () => {
    if (!player.currentStation) {
      player.playStation(STATIONS[0]);
    } else {
      player.togglePlay();
    }
  });

  prevBtn.addEventListener('click', () => {
    const currentId = player.currentStation ? player.currentStation.id : STATIONS[0].id;
    const currentIndex = STATIONS.findIndex((s) => s.id === currentId);
    const prevIndex = (currentIndex - 1 + STATIONS.length) % STATIONS.length;
    player.playStation(STATIONS[prevIndex]);
  });

  nextBtn.addEventListener('click', () => {
    const currentId = player.currentStation ? player.currentStation.id : STATIONS[0].id;
    const currentIndex = STATIONS.findIndex((s) => s.id === currentId);
    const nextIndex = (currentIndex + 1) % STATIONS.length;
    player.playStation(STATIONS[nextIndex]);
  });

  volumeSlider.addEventListener('input', (e) => {
    player.setVolume(parseFloat(e.target.value) / 100);
  });

  muteBtn.addEventListener('click', () => {
    const isMuted = player.toggleMute();
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderStations();
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-category');
      renderStations();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      player.togglePlay();
    } else if (e.key === 'm' || e.key === 'M') {
      muteBtn.click();
    }
  });

  /* ==========================================================================
     HISTORIAL DE CANCIONES IDENTIFICADAS
     ========================================================================== */

  let identifiedHistory = JSON.parse(localStorage.getItem('tunein_identified_history') || '[]');

  function saveSongToHistory(songData) {
    if (!songData || !songData.song) return;
    const realSong = cleanRealMeta(songData.song);
    if (!realSong) return;

    if (identifiedHistory.length > 0 && identifiedHistory[0].song.toLowerCase() === realSong.toLowerCase()) {
      return;
    }

    const realComposer = cleanRealMeta(songData.composer);
    const realAlbum = cleanRealMeta(songData.album);

    const item = {
      song: realSong,
      composer: realComposer,
      album: realAlbum,
      artwork: songData.artwork || 'assets/logos/cinema-radio.svg',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      spotifyQuery: encodeURIComponent(`${realComposer} ${realSong}`.trim()),
      ytQuery: encodeURIComponent(`${realComposer} ${realSong} soundtrack`.trim())
    };

    identifiedHistory.unshift(item);
    if (identifiedHistory.length > 15) identifiedHistory = identifiedHistory.slice(0, 15);

    localStorage.setItem('tunein_identified_history', JSON.stringify(identifiedHistory));
    renderSongHistory();
  }

  function renderSongHistory() {
    if (!npHistoryList) return;
    if (identifiedHistory.length === 0) {
      npHistoryList.innerHTML = `<span class="np-history-empty">${tr('history.empty')}</span>`;
      return;
    }

    npHistoryList.innerHTML = identifiedHistory
      .map(
        (item) => `
      <div class="np-history-item">
        <div class="np-history-item-left">
          <img src="${item.artwork}" alt="${item.song}" class="np-history-art" onerror="this.src='assets/icons/icon-192.svg'" />
          <div class="np-history-text">
            <span class="np-history-song" title="${item.song}">${item.song}</span>
            <span class="np-history-artist" title="${item.composer || ''}">${item.composer ? `${item.composer} · ` : ''}<small>${item.timestamp}</small></span>
          </div>
        </div>
        <div class="np-history-actions">
          <a href="https://open.spotify.com/search/${item.spotifyQuery}" target="_blank" rel="noopener noreferrer" class="np-history-btn np-history-spotify" title="Spotify">
            Spotify
          </a>
          <a href="https://www.youtube.com/results?search_query=${item.ytQuery}" target="_blank" rel="noopener noreferrer" class="np-history-btn np-history-yt" title="YouTube">
            YouTube
          </a>
        </div>
      </div>
    `
      )
      .join('');
  }

  if (npHistoryClearBtn) {
    npHistoryClearBtn.addEventListener('click', () => {
      identifiedHistory = [];
      localStorage.removeItem('tunein_identified_history');
      renderSongHistory();
    });
  }

  window.saveSongToHistory = saveSongToHistory;

  /* ==========================================================================
     TEMPORIZADOR DE APAGADO PERSISTENTE E INDEPENDIENTE (SLEEP TIMER)
     Basado en timestamp objetivo: cambiar de emisora o reconectar NUNCA lo resetea
     ========================================================================== */

  const SLEEP_STORAGE_KEY = 'tunein_sleep_end_ts';
  const sleepTimerBtn = document.getElementById('sleep-timer-btn');
  const sleepTimerDropdown = document.getElementById('sleep-timer-dropdown');
  const sleepTimerText = document.getElementById('sleep-timer-text');

  let sleepEndTimestamp = parseInt(sessionStorage.getItem(SLEEP_STORAGE_KEY) || '0', 10) || 0;
  let sleepCountdownInterval = null;

  function renderSleepTimerLabel() {
    if (!sleepTimerText || !sleepTimerBtn) return;
    const remainingMs = sleepEndTimestamp - Date.now();
    if (sleepEndTimestamp > 0 && remainingMs > 0) {
      const remainingSeconds = Math.ceil(remainingMs / 1000);
      const m = Math.floor(remainingSeconds / 60);
      const s = remainingSeconds % 60;
      const formattedTime = `${m}:${s < 10 ? '0' : ''}${s}`;
      const isCompactMobile = window.innerWidth <= 640;
      sleepTimerText.textContent = isCompactMobile
        ? formattedTime
        : tr('header.timerOffIn', { time: formattedTime });
      sleepTimerBtn.classList.add('is-active');
    } else {
      sleepTimerText.textContent = tr('header.timer');
      sleepTimerBtn.classList.remove('is-active');
    }
  }

  function clearSleepTimer() {
    sleepEndTimestamp = 0;
    sessionStorage.removeItem(SLEEP_STORAGE_KEY);
    if (sleepCountdownInterval) {
      clearInterval(sleepCountdownInterval);
      sleepCountdownInterval = null;
    }
    renderSleepTimerLabel();
  }

  function startSleepTimerTick() {
    if (sleepCountdownInterval) clearInterval(sleepCountdownInterval);
    renderSleepTimerLabel();

    sleepCountdownInterval = setInterval(() => {
      if (sleepEndTimestamp <= 0) {
        clearSleepTimer();
        return;
      }
      if (Date.now() >= sleepEndTimestamp) {
        clearSleepTimer();
        player.pause();
        // Mostrar aviso en el idioma activo cuando finaliza el temporizador
        if (ahaStatusIndicator) {
          ahaStatusIndicator.style.display = 'flex';
          ahaStatusIndicator.innerHTML = `<span>${tr('header.timerFinishedAlert')}</span>`;
          setTimeout(() => {
            if (ahaStatusIndicator) ahaStatusIndicator.style.display = 'none';
          }, 8000);
        }
      } else {
        renderSleepTimerLabel();
      }
    }, 1000);
  }

  // Restaurar temporizador activo si la sesión sigue vigente
  if (sleepEndTimestamp > Date.now()) {
    startSleepTimerTick();
  } else if (sleepEndTimestamp > 0) {
    clearSleepTimer();
  }

  window.addEventListener('resize', renderSleepTimerLabel);

  if (sleepTimerBtn && sleepTimerDropdown) {
    sleepTimerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = sleepTimerDropdown.style.display === 'flex';
      sleepTimerDropdown.style.display = isVisible ? 'none' : 'flex';
    });

    document.addEventListener('click', () => {
      if (sleepTimerDropdown) sleepTimerDropdown.style.display = 'none';
    });

    sleepTimerDropdown.querySelectorAll('.sleep-opt-btn').forEach((opt) => {
      opt.addEventListener('click', () => {
        const minutes = parseInt(opt.getAttribute('data-minutes'), 10);
        if (minutes === 0) {
          clearSleepTimer();
        } else {
          sleepEndTimestamp = Date.now() + minutes * 60 * 1000;
          sessionStorage.setItem(SLEEP_STORAGE_KEY, String(sleepEndTimestamp));
          startSleepTimerTick();
        }
        sleepTimerDropdown.style.display = 'none';
      });
    });
  }

  /* ==========================================================================
     DONACIONES DISCRETAS EN EL REPRODUCTOR (> 10 MINUTOS DE ESCUCHA REAL)
     ========================================================================== */

  const LISTEN_SECONDS_KEY = 'tunein_listening_seconds';
  const COFFEE_DISMISSED_KEY = 'tunein_coffee_dismissed';
  const DONATION_UNLOCK_SECONDS = 600; // 10 minutos acumulados reproduciendo música

  const coffeeSection = document.getElementById('coffee-donation-section');
  const coffeeAmountBtns = document.querySelectorAll('.coffee-amount-btn');
  const coffeePaypalBtn = document.getElementById('coffee-paypal-direct-btn');
  const coffeeDonateBtnLabel = document.getElementById('coffee-donate-btn-label');
  const coffeeQrImage = document.getElementById('coffee-qr-image');
  const coffeeQrToggleBtn = document.getElementById('coffee-qr-toggle-btn');
  const coffeeQrPopover = document.getElementById('coffee-qr-popover');
  const coffeeCloseBtn = document.getElementById('coffee-close-btn');
  const paypalEmail = 'josevicente@gmail.com';

  let selectedDonationAmount = '1.00';
  let accumulatedListeningSeconds = parseInt(localStorage.getItem(LISTEN_SECONDS_KEY) || '0', 10) || 0;

  function formatEuroAmount(amountStr) {
    const val = parseFloat(amountStr).toFixed(2);
    return getLang() === 'en' ? `€${val}` : `${val.replace('.', ',')} €`;
  }

  function updateDonationLinks(amount) {
    selectedDonationAmount = parseFloat(amount).toFixed(2);
    const itemName = 'Invitame a un cafe - TuneIn Cinema & Jazz';
    const paypalUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=${encodeURIComponent(paypalEmail)}&item_name=${encodeURIComponent(itemName)}&amount=${selectedDonationAmount}&currency_code=EUR`;

    if (coffeePaypalBtn) coffeePaypalBtn.href = paypalUrl;
    if (coffeeDonateBtnLabel) {
      coffeeDonateBtnLabel.textContent = tr('coffee.donateBtn', {
        amount: formatEuroAmount(selectedDonationAmount)
      });
    }
    if (coffeeQrImage) {
      coffeeQrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&data=${encodeURIComponent(paypalUrl)}`;
    }
  }

  function checkAndRevealCoffeeStrip() {
    if (!coffeeSection) return;
    const dismissed = sessionStorage.getItem(COFFEE_DISMISSED_KEY) === 'true';
    if (!dismissed && accumulatedListeningSeconds >= DONATION_UNLOCK_SECONDS) {
      coffeeSection.style.display = 'block';
      coffeeSection.setAttribute('aria-hidden', 'false');
    } else {
      coffeeSection.style.display = 'none';
      coffeeSection.setAttribute('aria-hidden', 'true');
    }
  }

  // Contabilizar tiempo real de escucha (solo cuando player.state === 'PLAYING')
  setInterval(() => {
    if (player.state === 'PLAYING') {
      accumulatedListeningSeconds += 1;
      // Guardar en localStorage cada 10 segundos o justo al alcanzar el umbral
      if (accumulatedListeningSeconds % 10 === 0 || accumulatedListeningSeconds === DONATION_UNLOCK_SECONDS) {
        localStorage.setItem(LISTEN_SECONDS_KEY, String(accumulatedListeningSeconds));
      }
      if (accumulatedListeningSeconds === DONATION_UNLOCK_SECONDS) {
        checkAndRevealCoffeeStrip();
      }
    }
  }, 1000);

  if (coffeeAmountBtns.length > 0 && coffeePaypalBtn) {
    coffeeAmountBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        coffeeAmountBtns.forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        updateDonationLinks(btn.getAttribute('data-amount') || '1.00');
      });
    });
  }

  if (coffeeQrToggleBtn && coffeeQrPopover) {
    coffeeQrToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = coffeeQrPopover.style.display === 'flex';
      coffeeQrPopover.style.display = open ? 'none' : 'flex';
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.coffee-qr-trigger-wrap')) {
        coffeeQrPopover.style.display = 'none';
      }
    });
  }

  if (coffeeCloseBtn && coffeeSection) {
    coffeeCloseBtn.addEventListener('click', () => {
      sessionStorage.setItem(COFFEE_DISMISSED_KEY, 'true');
      coffeeSection.style.display = 'none';
      coffeeSection.setAttribute('aria-hidden', 'true');
    });
  }

  checkAndRevealCoffeeStrip();

  /* ==========================================================================
     INTERNACIONALIZACIÓN (ES / EN) Y ARRANQUE INICIAL
     ========================================================================== */

  function refreshAllLocalizedUI() {
    if (window.i18n) window.i18n.applyDomTranslations();
    updateCategoryLabels();
    refreshVisitsUnitText();
    updateOnlineUI();
    renderSleepTimerLabel();
    updateDonationLinks(selectedDonationAmount);
    refreshPlayerStatusBadge();
    renderSongHistory();
    renderStations();
    if (player.currentStation) {
      updatePlayerUI(player.currentStation);
    }
  }

  if (langToggleBtn && window.i18n) {
    // Guardar preferencia de idioma al hacer clic en los enlaces dedicados / y /en/
    langToggleBtn.querySelectorAll('a[data-lang]').forEach((link) => {
      link.addEventListener('click', () => {
        const chosen = link.getAttribute('data-lang');
        if (chosen === 'es' || chosen === 'en') {
          localStorage.setItem('tunein_lang', chosen);
        }
      });
    });
    window.i18n.onChange(() => {
      refreshAllLocalizedUI();
    });
  }

  // Sincronización con hash de URL (acceso directo PWA)
  const initialHash = window.location.hash.replace('#', '');
  const matchedStation = STATIONS.find((s) => s.id === initialHash);
  const initialStation = matchedStation || STATIONS[0];

  refreshAllLocalizedUI();
  updatePlayerUI(initialStation);
  startNowPlayingEngine(initialStation);
});
