/**
 * @file js/i18n.js
 * @description Módulo ligero de internacionalización (ES / EN) para TuneIn Cinema & Jazz.
 * Detecta automáticamente el idioma del navegador (muestra inglés si no es español),
 * permite el cambio manual instantáneo y persiste la preferencia en localStorage.
 */

const I18N_DICTIONARY = {
  es: {
    // Cabecera y búsqueda
    'search.placeholder': 'Buscar por emisora, ciudad, dial o género...',
    'search.aria': 'Buscar emisoras de radio',
    'header.timer': 'Temporizador',
    'header.timerTitle': 'Temporizador de apagado (Sleep Timer)',
    'header.timerOffIn': 'Apagado en {time}',
    'header.timerHeader': 'Apagar radio en:',
    'header.timer15': '15 minutos',
    'header.timer30': '30 minutos',
    'header.timer45': '45 minutos',
    'header.timer60': '60 minutos (1 hora)',
    'header.timerCancel': 'Desactivar',
    'header.timerFinishedAlert': '⏱️ El temporizador de apagado ha finalizado. La radio se ha pausado.',
    'header.identify': 'Identificar Música',
    'header.identifyTitle': 'Identificar canción en emisión',
    'header.install': 'Instalar App',
    'header.installTitle': 'Instalar aplicación en dispositivo',
    'header.langToggleTitle': 'Cambiar idioma (ES / EN)',

    // Barra de estadísticas
    'stats.onlineLabel': 'En Línea Ahora',
    'stats.onlineListenerOne': 'oyente activo (escuchando)',
    'stats.onlineListenerMany': '{count} oyentes activos',
    'stats.onlineVisitorOne': 'visitante conectado',
    'stats.onlineVisitorMany': '{count} visitantes conectados',
    'stats.totalLabel': 'Visitas Reales',
    'stats.totalOne': 'visita real',
    'stats.totalMany': 'visitas totales',
    'stats.pwaLabel': 'Modo PWA',
    'stats.pwaValue': 'Instalable & Offline Shell',

    // Hero Banner
    'hero.tag': 'Colección Exclusiva de Emisoras',
    'hero.titleHtml': 'Radio Online de <span>Bandas Sonoras</span> y <span>Jazz</span> en Directo',
    'hero.descHtml': 'Sintoniza las mejores bandas sonoras, composiciones cinematográficas y los gigantes del jazz clásico y contemporáneo. Con emisión directa garantizada de <strong>Radio Klara (Valencia)</strong>, <strong>Radio 3 (RNE)</strong> y <strong>Radio 5 (RNE)</strong>.',
    'hero.feat1': '⚡ Protocolo Adaptativo HLS + Icecast Direct',
    'hero.feat2': '🛡️ Proxy de Metadatos sin Bloqueos CORS',
    'hero.feat3': '📱 Progressive Web App (PWA) Lista',

    // Filtros
    'filter.all': 'Todas las Emisoras ({count})',
    'filter.soundtrack': '🎬 Bandas Sonoras & Cine ({count})',
    'filter.jazz': '🎷 Jazz & Bebop ({count})',
    'filter.spanish': '🇪🇸 Emisoras Españolas ({count})',
    'filter.favorites': '★ Mis Favoritas',

    // Secciones de emisoras
    'section.featuredTitle': 'Emisoras Destacadas',
    'section.featuredSub': 'Sintonización instantánea',
    'section.catalogTitle': 'Dial Completo de Transmisión',
    'section.catalogSub': '{count} canales seleccionados en directo',
    'group.soundtrackTitle': '🎬 Bandas Sonoras & Música de Cine',
    'group.soundtrackSub': 'Partituras cinematográficas, Hollywood, compositores sinfónicos y sesiones de autor',
    'group.jazzTitle': '🎷 Jazz, Bebop, Swing & Lounge',
    'group.jazzSub': 'Grandes maestros del jazz acústico, swing cosmopolita, smooth jazz y rare groove',
    'group.stationsCount': '{count} emisoras',
    'card.spain': 'España',
    'card.identifyBtn': '🔍 Identificar qué suena',
    'card.identifyTitle': 'Abrir identificador para esta emisora',
    'card.detailLink': 'Ficha de la emisora →',
    'card.playAria': 'Reproducir {name}',
    'card.favAria': 'Favorito',
    'card.emptyTitle': 'No se encontraron emisoras',
    'card.emptyDesc': 'Prueba a buscar otro término o selecciona una categoría diferente.',
    'klara.liveBso': '🔴 AHORA: BANDAS SONORAS',
    'klara.liveJazz': '🎷 AHORA: JAZZ & BLUES',
    'klara.genreBso': 'Bandas Sonoras & Cine (En Emisión Directa)',
    'klara.genreJazz': 'Jazz & Blues (En Emisión)',
    'klara.schedule': 'BSO: Jue 22-24h · Dom 22-24h · Mar 02-04h (resto Jazz)',

    // Now Playing Banner
    'np.badgeLive': 'SONANDO AHORA',
    'np.badgeOnAir': '🔴 EN ANTENA AHORA',
    'np.badgeDirect': '📻 SINTONÍA EN DIRECTO',
    'np.badgeIdentified': '✨ CANCIÓN IDENTIFICADA',
    'np.badgeAutoIdentified': '⚡ IDENTIFICADO AUTOMÁTICAMENTE',
    'np.badgeShazam': '⚡ IDENTIFICADO CON SHAZAM / AHA',
    'np.loading': 'Cargando sintonía...',
    'np.composerLabel': 'Compositor:',
    'np.albumLabel': 'Banda Sonora / Álbum:',
    'np.epgSpainTime': 'Hora de España',
    'np.epgWebSource': '🌐 Web Oficial de la Emisora',
    'np.epgOfficialSource': '🕒 Programación EPG Oficial en Antena',
    'np.epgLink': '📋 Ver Escaleta & Playlist Oficial',
    'np.epgRefresh': '🔄 Consultar Web de la Emisora',
    'np.epgRefreshing': '⏳ Consultando web oficial...',

    // Identificador Acústico
    'aha.title': 'Identificador Acústico (Tipo AHA Music & Shazam)',
    'aha.desc': 'Pulsa para escuchar la música que suena y detectar título, compositor y carátula al instante.',
    'aha.btnIdle': 'Escuchar e Identificar Ahora',
    'aha.btnListening': 'Escuchando... ({secs}s)',
    'aha.btnAutoListening': 'Auto-Escuchando ({secs}s)...',
    'aha.btnAnalyzing': '🧠 Analizando acústica...',
    'aha.btnAutoIdentifying': '⚡ Auto-Identificando...',
    'aha.statusAutoStart': '⚡ Reconociendo música automáticamente en emisión...',
    'aha.statusDirectStream': '📡 Conectando con la señal en directo y analizando huella acústica...',
    'aha.statusAutoDirectStream': '⚡ Identificando canción directamente del stream digital...',
    'aha.statusListening': '🎧 Escuchando audio en directo... Permanece escuchando unos segundos',
    'aha.statusListeningCount': '🎧 Escuchando audio... ({secs}s restantes)',
    'aha.statusAnalyzing': '🧠 Analizando huella acústica con el motor de Shazam...',
    'aha.statusSuccess': '✨ ¡Canción identificada! <strong>{song}</strong>{composer}',
    'aha.statusAutoSuccess': '✨ ¡Canción detectada automáticamente! <strong>{song}</strong>{composer}',
    'aha.statusNotFound': 'No se detectó una huella acústica clara en este instante. Prueba de nuevo en unos segundos.',
    'aha.statusAutoNotFound': 'Emisión sin música identificable en este momento.',
    'aha.errUnsupported': 'Tu navegador no soporta captura de audio mediante micrófono.',
    'aha.errMicDenied': 'Permiso de micrófono no concedido para escuchar.',
    'aha.errAudioAccess': 'Error accediendo al audio: {msg}',
    'aha.errGeneric': 'Error durante la captura o identificación del audio.',
    'aha.alertUnavailable': 'El servicio de identificación acústica no está disponible en este momento.',

    // Buscador manual e Historial
    'manual.label': 'Buscador Manual e Identificador de Canciones:',
    'manual.sublabel': 'Encuentra al instante carátula HD, compositor y tema oficial',
    'manual.placeholder': 'Escribe compositor (Morricone, Williams, Zimmer...), película o verso...',
    'manual.btn': '🔍 Identificar Canción',
    'manual.btnLoading': 'Identificando...',
    'manual.searching': '🔍 Consultando base de datos musical en tiempo real...',
    'manual.noResults': 'No se encontraron coincidencias exactas. Prueba con otro nombre de compositor, artista o título.',
    'manual.error': 'Error al conectar con el servicio de búsqueda musical.',
    'manual.selectTag': '✓ Fijar',
    'manual.quickLabel': 'Compositores rápidos:',
    'history.title': '🕒 Historial de Pistas Identificadas',
    'history.clear': 'Borrar historial',
    'history.empty': 'Aún no se ha identificado ninguna canción en esta sesión.',

    // Reproductor inferior
    'player.selectStation': 'Selecciona una emisora',
    'player.ready': 'Listo para emitir',
    'player.live': 'EN DIRECTO',
    'player.buffering': 'CONECTANDO...',
    'player.paused': 'EN PAUSA',
    'player.error': 'ERROR DE CONEXIÓN',
    'player.prevTitle': 'Emisora anterior',
    'player.nextTitle': 'Siguiente emisora',
    'player.playTitle': 'Reproducir / Pausar (Espacio)',
    'player.muteTitle': 'Silenciar (M)',
    'player.errDecode': 'Error al decodificar la señal de audio de la emisora.',
    'player.errHlsFatal': 'Fallo irrecuperable en la transmisión HLS.',
    'player.errHlsUnsupported': 'Tu navegador no admite reproducción de transmisiones HLS.',
    'player.errConnect': 'No se pudo conectar con la emisora.',

    // Bloque discreto de donaciones (aparece tras 10 min de escucha)
    'coffee.title': '¿Disfrutando de la música? Invítame a un café',
    'coffee.descHtml': 'Llevas más de 10 minutos escuchando gratis y sin anuncios. Apoya los servidores desde <strong>0,50 €</strong> a <strong>5,00 €</strong> vía PayPal.',
    'coffee.chooseAmount': 'Cantidad:',
    'coffee.donateBtn': 'Donar {amount}',
    'coffee.qrBadge': 'QR PayPal',
    'coffee.closeTitle': 'Ocultar aviso',
    'coffee.toggleQr': 'Mostrar QR',

    // Textos alternativos descriptivos
    'alt.stationLogo': 'Logo de {name} {city}',
    'alt.trackCover': 'Carátula de {song} en {station}',

    // Sección Preguntas Frecuentes (FAQ)
    'faq.title': 'Preguntas Frecuentes',
    'faq.subtitle': 'Guía rápida sobre nuestras emisoras de cine, jazz e identificador',
    'faq.q1': '¿Qué emisoras de bandas sonoras hay online?',
    'faq.a1Html': 'Puedes sintonizar gratis y en directo emisoras dedicadas 24/7 a música de cine, series y videojuegos como <strong>0N Movies on Radio</strong>, <strong>StreamingSoundtracks.com</strong>, <strong>CINEMUSIC Radio Francia</strong>, <strong>Cinemix Radio</strong>, <strong>Soundtrack Radio Station</strong>, <strong>Cinema Radio Madrid</strong>, <strong>La música y el cine (RNE)</strong>, <strong>Radio Clásica (RNE)</strong> y las franjas de BSO de <strong>Radio Klara Valencia</strong>.',
    'faq.q2': '¿Cómo identificar una canción que suena en la radio?',
    'faq.a2Html': 'Las emisoras digitales muestran automáticamente el título, compositor y carátula oficial sin bloqueos. Si suena una canción en una emisora analógica o sin metadatos, pulsa el botón <strong>Escuchar e Identificar Ahora</strong> (motor acústico tipo AHA Music y Shazam) para detectarla al instante y abrirla en Spotify o YouTube.',
    'faq.q3': '¿Qué emisoras de jazz en directo se pueden escuchar gratis?',
    'faq.a3Html': 'Dispones de radios especializadas en jazz clásico, bebop, swing, smooth y acid jazz como <strong>Jazz Radio BCN (Barcelona)</strong>, <strong>TSF Jazz París</strong>, <strong>JazzRadio 106.8 Berlin</strong>, <strong>Instrumental Jazz</strong>, <strong>Smooth Jazz Lounge</strong>, <strong>100% Acid Jazz</strong>, <strong>Jazz Radio Classic</strong>, <strong>Adroit Jazz Underground</strong> y <strong>Radio Klara</strong>.',

    // Compartir lo que suena (Now Playing)
    'np.shareBtn': 'Compartir',
    'np.shareTitle': 'Compartir lo que suena',
    'np.shareAria': 'Compartir la canción o emisora que está sonando',
    'np.shareCopied': '¡Enlace copiado!',
    'np.shareTextTrack': '🎧 Escuchando "{track}" en {station} gratis y sin anuncios:',
    'np.shareTextStation': '🎧 Escuchando {station} en directo gratis y sin anuncios:',

    // Pie de directorio indexable
    'footer.categories': 'Directorio por Género',
    'footer.soundtracksLink': '🎬 Emisoras de Bandas Sonoras & Cine',
    'footer.jazzLink': '🎷 Emisoras de Jazz, Bebop & Swing',
    'footer.moods': 'Modos de Escucha',
    'footer.studyLink': '📚 Música de Cine para Estudiar',
    'footer.workLink': '💼 Jazz Instrumental para Trabajar',
    'footer.sleepLink': '🌙 Radio Relajante para Dormir',
    'footer.guides': 'Compositores y Guías',
    'footer.williamsLink': '🎻 Radio John Williams & Hans Zimmer',
    'footer.morriconeLink': '🎞️ Radio Ennio Morricone & Cine',
    'footer.davisLink': '🎺 Radio Miles Davis & John Coltrane',
    'footer.identifyGuideLink': '🎙️ Cómo Identificar Canciones de Radio',
    'footer.pomodoroLink': '⏱️ Radio Pomodoro (25/5 sin Anuncios)',
    'footer.alternativeLink': '⚡ Alternativa a TuneIn sin Anuncios',
    'footer.widgetLink': '🧩 Widget Embebible Gratis (<iframe>)',
    'footer.stations': 'Fichas de Emisoras en Directo',
    'footer.legal': 'Información y Confianza',
    'footer.privacyLink': '🔒 Política de Privacidad',
    'footer.contactLink': '✉️ Contacto y Sugerencias'
  },

  en: {
    // Header & search
    'search.placeholder': 'Search by station, city, dial or genre...',
    'search.aria': 'Search radio stations',
    'header.timer': 'Sleep Timer',
    'header.timerTitle': 'Sleep Timer',
    'header.timerOffIn': 'Off in {time}',
    'header.timerHeader': 'Turn radio off in:',
    'header.timer15': '15 minutes',
    'header.timer30': '30 minutes',
    'header.timer45': '45 minutes',
    'header.timer60': '60 minutes (1 hour)',
    'header.timerCancel': 'Turn off',
    'header.timerFinishedAlert': '⏱️ Sleep timer finished. Radio playback has been paused.',
    'header.identify': 'Identify Music',
    'header.identifyTitle': 'Identify currently playing song',
    'header.install': 'Install App',
    'header.installTitle': 'Install app on device',
    'header.langToggleTitle': 'Switch language (ES / EN)',

    // Stats bar
    'stats.onlineLabel': 'Online Now',
    'stats.onlineListenerOne': 'active listener (playing)',
    'stats.onlineListenerMany': '{count} active listeners',
    'stats.onlineVisitorOne': 'connected visitor',
    'stats.onlineVisitorMany': '{count} connected visitors',
    'stats.totalLabel': 'Real Visits',
    'stats.totalOne': 'real visit',
    'stats.totalMany': 'total visits',
    'stats.pwaLabel': 'PWA Mode',
    'stats.pwaValue': 'Installable & Offline Shell',

    // Hero Banner
    'hero.tag': 'Exclusive Curated Radio Collection',
    'hero.titleHtml': 'Live <span>Film Soundtracks</span> &amp; <span>Jazz</span> Online Radio',
    'hero.descHtml': 'Tune in to the finest film scores, orchestral soundtracks, and legends of classic and contemporary jazz. Direct streaming from <strong>Radio Klara (Valencia)</strong>, <strong>Radio 3 (RNE)</strong>, and <strong>Radio 5 (RNE)</strong>.',
    'hero.feat1': '⚡ Adaptive HLS + Direct Icecast Streaming',
    'hero.feat2': '🛡️ CORS-Free Live Metadata Proxy',
    'hero.feat3': '📱 Progressive Web App (PWA) Ready',

    // Filters
    'filter.all': 'All Stations ({count})',
    'filter.soundtrack': '🎬 Film Scores & Cinema ({count})',
    'filter.jazz': '🎷 Jazz & Bebop ({count})',
    'filter.spanish': '🇪🇸 Spanish Stations ({count})',
    'filter.favorites': '★ My Favorites',

    // Station sections
    'section.featuredTitle': 'Featured Stations',
    'section.featuredSub': 'Instant tuning',
    'section.catalogTitle': 'Full Broadcast Dial',
    'section.catalogSub': '{count} handpicked live channels',
    'group.soundtrackTitle': '🎬 Film Scores & Cinema Music',
    'group.soundtrackSub': 'Cinematic scores, Hollywood classics, symphonic composers, and curated sessions',
    'group.jazzTitle': '🎷 Jazz, Bebop, Swing & Lounge',
    'group.jazzSub': 'Acoustic jazz masters, cosmopolitan swing, smooth jazz, and rare groove',
    'group.stationsCount': '{count} stations',
    'card.spain': 'Spain',
    'card.identifyBtn': '🔍 Identify track',
    'card.identifyTitle': 'Open song identifier for this station',
    'card.detailLink': 'Station page →',
    'card.playAria': 'Play {name}',
    'card.favAria': 'Favorite',
    'card.emptyTitle': 'No stations found',
    'card.emptyDesc': 'Try searching another term or selecting a different category.',
    'klara.liveBso': '🔴 LIVE NOW: FILM SCORES',
    'klara.liveJazz': '🎷 LIVE NOW: JAZZ & BLUES',
    'klara.genreBso': 'Film Scores & Cinema (Live Broadcast)',
    'klara.genreJazz': 'Jazz & Blues (On Air)',
    'klara.schedule': 'Scores: Thu 22-24h · Sun 22-24h · Tue 02-04h CET (otherwise Jazz)',

    // Now Playing Banner
    'np.badgeLive': 'NOW PLAYING',
    'np.badgeOnAir': '🔴 ON AIR NOW',
    'np.badgeDirect': '📻 LIVE BROADCAST',
    'np.badgeIdentified': '✨ TRACK IDENTIFIED',
    'np.badgeAutoIdentified': '⚡ AUTO-IDENTIFIED',
    'np.badgeShazam': '⚡ IDENTIFIED WITH SHAZAM / AHA',
    'np.loading': 'Loading station...',
    'np.composerLabel': 'Composer:',
    'np.albumLabel': 'Soundtrack / Album:',
    'np.epgSpainTime': 'Spain Time',
    'np.epgWebSource': '🌐 Official Station Website',
    'np.epgOfficialSource': '🕒 Official EPG Schedule On Air',
    'np.epgLink': '📋 View Official Playlist & Schedule',
    'np.epgRefresh': '🔄 Refresh Station Website',
    'np.epgRefreshing': '⏳ Checking official website...',

    // Acoustic Identifier
    'aha.title': 'Acoustic Identifier (AHA Music & Shazam Style)',
    'aha.desc': 'Tap to listen to the live broadcast and instantly detect title, composer, and artwork.',
    'aha.btnIdle': 'Listen & Identify Now',
    'aha.btnListening': 'Listening... ({secs}s)',
    'aha.btnAutoListening': 'Auto-Listening ({secs}s)...',
    'aha.btnAnalyzing': '🧠 Analyzing audio...',
    'aha.btnAutoIdentifying': '⚡ Auto-Identifying...',
    'aha.statusAutoStart': '⚡ Automatically recognizing music on air...',
    'aha.statusDirectStream': '📡 Connecting to live signal and analyzing acoustic fingerprint...',
    'aha.statusAutoDirectStream': '⚡ Identifying track directly from digital stream...',
    'aha.statusListening': '🎧 Listening to live audio... Please hold on a few seconds',
    'aha.statusListeningCount': '🎧 Listening to audio... ({secs}s left)',
    'aha.statusAnalyzing': '🧠 Analyzing acoustic fingerprint with Shazam engine...',
    'aha.statusSuccess': '✨ Track identified! <strong>{song}</strong>{composer}',
    'aha.statusAutoSuccess': '✨ Track auto-detected! <strong>{song}</strong>{composer}',
    'aha.statusNotFound': 'No clear acoustic match found right now. Please try again in a few seconds.',
    'aha.statusAutoNotFound': 'No identifiable music detected at this moment.',
    'aha.errUnsupported': 'Your browser does not support microphone audio capture.',
    'aha.errMicDenied': 'Microphone permission was denied.',
    'aha.errAudioAccess': 'Error accessing audio: {msg}',
    'aha.errGeneric': 'Error during audio capture or identification.',
    'aha.alertUnavailable': 'The acoustic identification service is currently unavailable.',

    // Manual Search & History
    'manual.label': 'Manual Song Search & Identifier:',
    'manual.sublabel': 'Instantly find HD cover art, composer, and official track',
    'manual.placeholder': 'Type composer (Morricone, Williams, Zimmer...), movie, or track...',
    'manual.btn': '🔍 Identify Song',
    'manual.btnLoading': 'Searching...',
    'manual.searching': '🔍 Querying live music database...',
    'manual.noResults': 'No exact matches found. Try another composer, artist, or title.',
    'manual.error': 'Error connecting to music search service.',
    'manual.selectTag': '✓ Pin',
    'manual.quickLabel': 'Quick composers:',
    'history.title': '🕒 Identified Tracks History',
    'history.clear': 'Clear history',
    'history.empty': 'No songs identified yet in this session.',

    // Bottom Player
    'player.selectStation': 'Select a station',
    'player.ready': 'Ready to stream',
    'player.live': 'LIVE',
    'player.buffering': 'CONNECTING...',
    'player.paused': 'PAUSED',
    'player.error': 'CONNECTION ERROR',
    'player.prevTitle': 'Previous station',
    'player.nextTitle': 'Next station',
    'player.playTitle': 'Play / Pause (Space)',
    'player.muteTitle': 'Mute (M)',
    'player.errDecode': 'Error decoding the station audio stream.',
    'player.errHlsFatal': 'Unrecoverable error in HLS stream.',
    'player.errHlsUnsupported': 'Your browser does not support HLS playback.',
    'player.errConnect': 'Could not connect to the radio station.',

    // Discreet Donation bar (shown after 10 min of listening)
    'coffee.title': 'Enjoying the music? Buy me a coffee',
    'coffee.descHtml': 'You have listened for over 10 minutes ad-free. Support server costs from <strong>€0.50</strong> to <strong>€5.00</strong> via PayPal.',
    'coffee.chooseAmount': 'Amount:',
    'coffee.donateBtn': 'Donate {amount}',
    'coffee.qrBadge': 'PayPal QR',
    'coffee.closeTitle': 'Dismiss notice',
    'coffee.toggleQr': 'Show QR',

    // Descriptive alt text
    'alt.stationLogo': 'Logo of {name} {city}',
    'alt.trackCover': 'Cover art for {song} on {station}',

    // Frequently Asked Questions (FAQ)
    'faq.title': 'Frequently Asked Questions',
    'faq.subtitle': 'Quick guide to our film score & jazz stations and song identifier',
    'faq.q1': 'Which film soundtrack radio stations are available online?',
    'faq.a1Html': 'You can stream 24/7 movie, TV, and video game score stations including <strong>0N Movies on Radio</strong>, <strong>StreamingSoundtracks.com</strong>, <strong>CINEMUSIC Radio France</strong>, <strong>Cinemix Radio</strong>, <strong>Soundtrack Radio Station</strong>, <strong>Cinema Radio Madrid</strong>, <strong>La música y el cine (RNE)</strong>, <strong>Radio Clásica (RNE)</strong>, and film score hours on <strong>Radio Klara Valencia</strong>.',
    'faq.q2': 'How can I identify a song currently playing on the radio?',
    'faq.a2Html': 'Digital stations automatically display the live song title, composer, and official cover art. If you are listening to an analog station without metadata, tap <strong>Listen &amp; Identify Now</strong> (AHA Music &amp; Shazam acoustic engine) to detect the track in seconds and open it on Spotify or YouTube.',
    'faq.q3': 'Which live jazz radio stations can I listen to for free?',
    'faq.a3Html': 'Enjoy classic jazz, bebop, swing, smooth, and acid jazz stations such as <strong>Jazz Radio BCN (Barcelona)</strong>, <strong>TSF Jazz Paris</strong>, <strong>JazzRadio 106.8 Berlin</strong>, <strong>Instrumental Jazz</strong>, <strong>Smooth Jazz Lounge</strong>, <strong>100% Acid Jazz</strong>, <strong>Jazz Radio Classic</strong>, <strong>Adroit Jazz Underground</strong>, and <strong>Radio Klara</strong>.',

    // Share Now Playing
    'np.shareBtn': 'Share',
    'np.shareTitle': 'Share what is playing now',
    'np.shareAria': 'Share the current track or radio station',
    'np.shareCopied': 'Link copied!',
    'np.shareTextTrack': '🎧 Listening to "{track}" on {station} free & ad-free:',
    'np.shareTextStation': '🎧 Listening live to {station} free & ad-free:',

    // Crawlable directory footer
    'footer.categories': 'Browse by Genre',
    'footer.soundtracksLink': '🎬 Film Soundtracks & Cinema Stations',
    'footer.jazzLink': '🎷 Jazz, Bebop & Swing Stations',
    'footer.moods': 'Listening Moods',
    'footer.studyLink': '📚 Film Scores for Studying',
    'footer.workLink': '💼 Instrumental Jazz for Work',
    'footer.sleepLink': '🌙 Relaxing Radio for Sleep',
    'footer.guides': 'Composers & Guides',
    'footer.williamsLink': '🎻 John Williams & Hans Zimmer Radio',
    'footer.morriconeLink': '🎞️ Ennio Morricone & Cinema Radio',
    'footer.davisLink': '🎺 Miles Davis & John Coltrane Radio',
    'footer.identifyGuideLink': '🎙️ How to Identify Radio Songs',
    'footer.pomodoroLink': '⏱️ Pomodoro Radio Timer (Ad-Free)',
    'footer.alternativeLink': '⚡ Ad-Free TuneIn Alternative',
    'footer.widgetLink': '🧩 Free Embeddable Radio Widget',
    'footer.stations': 'Live Station Pages',
    'footer.legal': 'Information & Trust',
    'footer.privacyLink': '🔒 Privacy Policy',
    'footer.contactLink': '✉️ Contact & Submissions'
  }
};

class I18nService {
  constructor() {
    this.storageKey = 'tunein_lang';
    this.listeners = [];
    this.lang = this._detectInitialLanguage();
    document.documentElement.lang = this.lang;
  }

  /**
   * Detecta el idioma inicial priorizando la URL dedicada (/en/ -> 'en') para SEO internacional.
   * En la URL raíz (/), respeta la preferencia guardada o mantiene español en la ruta española.
   * @returns {'es'|'en'}
   */
  _detectInitialLanguage() {
    const path = (window.location.pathname || '/').toLowerCase();
    if (path === '/en' || path.startsWith('/en/')) {
      return 'en';
    }
    const saved = localStorage.getItem(this.storageKey);
    if (saved === 'es' || saved === 'en') {
      return saved;
    }
    return 'es';
  }

  /**
   * Devuelve el código del idioma activo ('es' o 'en').
   * @returns {'es'|'en'}
   */
  getLanguage() {
    return this.lang;
  }

  /**
   * Cambia el idioma activo, lo persiste en localStorage y actualiza el DOM.
   * @param {'es'|'en'} newLang
   */
  setLanguage(newLang) {
    if (newLang !== 'es' && newLang !== 'en') return;
    this.lang = newLang;
    localStorage.setItem(this.storageKey, newLang);
    document.documentElement.lang = newLang;
    this.applyDomTranslations();
    this._updateToggleButtons();
    this.listeners.forEach((cb) => {
      try {
        cb(newLang);
      } catch (err) {
        console.warn('[i18n] Error en listener de cambio de idioma:', err);
      }
    });
  }

  /**
   * Alterna entre español e inglés.
   */
  toggleLanguage() {
    this.setLanguage(this.lang === 'es' ? 'en' : 'es');
  }

  /**
   * Suscribe una función a ejecutar cada vez que cambie el idioma.
   * @param {Function} callback
   */
  onChange(callback) {
    if (typeof callback === 'function') {
      this.listeners.push(callback);
    }
  }

  /**
   * Traduce una clave con interpolación opcional de variables {var}.
   * @param {string} key
   * @param {Object} params
   * @returns {string}
   */
  t(key, params = {}) {
    const dict = I18N_DICTIONARY[this.lang] || I18N_DICTIONARY.en;
    let text = dict[key] !== undefined ? dict[key] : (I18N_DICTIONARY.es[key] || key);
    Object.keys(params).forEach((k) => {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(params[k]));
    });
    return text;
  }

  /**
   * Aplica traducciones a todos los elementos del DOM marcados con data-i18n*.
   */
  applyDomTranslations() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = this.t(key);
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key) el.innerHTML = this.t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', this.t(key));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', this.t(key));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', this.t(key));
    });
    this._updateToggleButtons();
  }

  /**
   * Sincroniza el estado visual del interruptor ES / EN en la cabecera.
   * @private
   */
  _updateToggleButtons() {
    const toggleBtn = document.getElementById('lang-toggle-btn');
    if (!toggleBtn) return;
    const esSpan = toggleBtn.querySelector('[data-lang="es"]');
    const enSpan = toggleBtn.querySelector('[data-lang="en"]');
    if (esSpan) esSpan.classList.toggle('is-active', this.lang === 'es');
    if (enSpan) enSpan.classList.toggle('is-active', this.lang === 'en');
    toggleBtn.setAttribute('title', this.t('header.langToggleTitle'));
  }
}

// Instancia global y función abreviada t()
const i18n = new I18nService();
window.i18n = i18n;
window.t = (key, params) => i18n.t(key, params);
