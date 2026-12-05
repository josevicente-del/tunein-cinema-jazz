/**
 * @file scripts/build-seo.js
 * @description Generador SSG (Static Site Generation) para optimización SEO integral de TuneIn Cinema & Jazz.
 * Realiza automáticamente:
 * 1. Pre-renderizado estático (SSG) del listado completo de emisoras y tarjetas destacadas en index.html.
 * 2. Inyección del listado estructurado ItemList en JSON-LD en index.html.
 * 3. Generación de páginas indexables de categoría (/bandas-sonoras.html y /jazz.html) con texto editorial único.
 * 4. Generación de 19 fichas individuales de emisora (/emisoras/<id>.html) con texto único, Schema RadioStation,
 *    reproductor rápido y enlazado interno por género.
 * 5. Generación del sitemap.xml completo con todas las URLs indexables e imagen social PNG 1200x630.
 */

const fs = require('fs');
const path = require('path');
const { STATIONS, STATION_GROUPS } = require('../js/stations.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_URL = 'https://tunein-cinema-jazz.vercel.app';
const OG_IMAGE_URL = `${SITE_URL}/assets/og-image.png`;
const TODAY = new Date().toISOString().split('T')[0];

/**
 * Escapa caracteres HTML especiales para salida segura.
 * @param {string} str
 * @returns {string}
 */
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Recorta una meta description de forma limpia entre ~145 y 158 caracteres sin cortar palabras.
 * @param {string} text
 * @param {number} maxLen
 * @returns {string}
 */
function fitMetaDescription(text, maxLen = 156) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 110 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–]+$/, '') + '.';
}

/**
 * Construye el texto alternativo descriptivo y personalizado para el logo de cada emisora.
 * @param {Object} station
 * @returns {string}
 */
function buildStationAlt(station) {
  const location = station.city && station.city !== 'Global' ? station.city : (station.country || '');
  return `Logo de ${station.name}${location ? ' ' + location : ''}`.replace(/\s+/g, ' ').trim();
}

/**
 * Renderiza el HTML estático de una tarjeta de emisora (compatible 100% con el CSS y JS cliente).
 * @param {Object} station
 * @param {boolean} isCompact
 * @param {string} assetPrefix Prefijo relativo para logos ('' en raíz, '../' en /emisoras/)
 * @returns {string}
 */
function renderStaticStationCard(station, isCompact = false, assetPrefix = '') {
  const is0NMovies = station.id === 'movies-on-radio';
  const altText = escHtml(buildStationAlt(station));
  const detailHref = `/emisoras/${station.id}.html`;

  return `
      <article class="station-card" data-id="${escHtml(station.id)}">
        <div class="station-card-media">
          <img src="${assetPrefix}${escHtml(station.logo)}" alt="${altText}" class="station-logo" loading="lazy" />
          <div class="station-overlay">
            <button class="play-overlay-btn" aria-label="Reproducir ${escHtml(station.name)}" data-action="play" data-id="${escHtml(station.id)}">▶</button>
          </div>
          <button class="fav-btn" aria-label="Favorito" data-action="fav" data-id="${escHtml(station.id)}">★</button>
          ${is0NMovies ? '<span class="soundtrack-lead-badge">★ 24/7 BSO</span>' : ''}
          ${station.isSpanish ? '<span class="spain-badge">España</span>' : ''}
        </div>
        <div class="station-card-info">
          <div class="station-card-header">
            <h3 class="station-name">${escHtml(station.name)}</h3>
          </div>
          <p class="station-dial">${escHtml(station.dial)}</p>
          <p class="station-genre-tag">${escHtml(station.genre)}</p>
          ${!isCompact ? `<p class="station-desc">${escHtml(station.description)}</p>` : ''}
          <a href="${detailHref}" class="station-detail-link" title="Ver ficha completa de ${escHtml(station.name)}">Ficha de la emisora →</a>
        </div>
      </article>`.trim();
}

/**
 * Reemplaza el contenido entre dos marcadores SSG dentro de un archivo HTML.
 */
function replaceMarkerBlock(html, markerName, content) {
  const startTag = `<!-- SSG:${markerName}_START -->`;
  const endTag = `<!-- SSG:${markerName}_END -->`;
  const startIdx = html.indexOf(startTag);
  const endIdx = html.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1) {
    throw new Error(`No se encontraron los marcadores SSG para ${markerName}`);
  }
  return (
    html.slice(0, startIdx + startTag.length) +
    '\n' +
    content +
    '\n        ' +
    html.slice(endIdx)
  );
}

/**
 * Paso 1: Pre-renderiza index.html con emisoras, enlaces de directorio e ItemList JSON-LD.
 */
function prerenderIndexHtml() {
  const indexPath = path.join(ROOT_DIR, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');

  // 1. Emisoras destacadas
  const featuredHtml = STATIONS.filter((s) => s.isFeatured)
    .map((s) => renderStaticStationCard(s, true))
    .join('\n');

  // 2. Catálogo completo agrupado por género
  const catalogHtml = STATION_GROUPS.map((grp) => {
    const grpStations = STATIONS.filter((s) => s.group === grp.id);
    if (grpStations.length === 0) return '';
    return `
        <div class="group-section-wrapper" id="group-${escHtml(grp.id)}">
          <div class="group-header">
            <div class="group-title-wrap">
              <h3 class="group-title">${escHtml(grp.title)}</h3>
              <p class="group-subtitle">${escHtml(grp.subtitle)}</p>
            </div>
            <span class="group-counter-pill">${grpStations.length} emisoras</span>
          </div>
          <div class="group-grid">
            ${grpStations.map((s) => renderStaticStationCard(s, false)).join('\n')}
          </div>
        </div>`.trim();
  }).join('\n');

  // 3. Enlaces de directorio de emisoras en el footer
  const footerLinksHtml = STATIONS.map(
    (s) => `<li><a href="/emisoras/${escHtml(s.id)}.html">${escHtml(s.name)}</a></li>`
  ).join('\n            ');

  html = replaceMarkerBlock(html, 'FEATURED', featuredHtml);
  html = replaceMarkerBlock(html, 'CATALOG', catalogHtml);
  html = replaceMarkerBlock(html, 'FOOTER_STATIONS', footerLinksHtml);

  // 4. Actualizar JSON-LD en index.html añadiendo/actualizando ItemList de las emisoras
  const ldStartMarker = '<script type="application/ld+json">';
  const ldStart = html.indexOf(ldStartMarker);
  const ldEnd = html.indexOf('</script>', ldStart);
  if (ldStart !== -1 && ldEnd !== -1) {
    const jsonRaw = html.slice(ldStart + ldStartMarker.length, ldEnd).trim();
    const schemaObj = JSON.parse(jsonRaw);
    schemaObj['@graph'] = schemaObj['@graph'].filter((node) => node['@type'] !== 'ItemList');
    schemaObj['@graph'].push({
      '@type': 'ItemList',
      '@id': `${SITE_URL}/#station-list`,
      name: 'Emisoras de Bandas Sonoras y Jazz en Directo',
      numberOfItems: STATIONS.length,
      itemListElement: STATIONS.map((s, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: s.name,
        url: `${SITE_URL}/emisoras/${s.id}.html`
      }))
    });
    const prettySchema = JSON.stringify(schemaObj, null, 2)
      .split('\n')
      .map((line) => '  ' + line)
      .join('\n');
    html =
      html.slice(0, ldStart + ldStartMarker.length) +
      '\n' +
      prettySchema +
      '\n  ' +
      html.slice(ldEnd);
  }

  fs.writeFileSync(indexPath, html, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), html, 'utf8');
  console.log(`[SSG] index.html pre-renderizado con ${STATIONS.length} emisoras y JSON-LD ItemList.`);
}

/**
 * Plantilla HTML base compartida para páginas indexables (categorías y fichas de emisora).
 */
function renderSubpageLayout({ title, description, canonicalPath, schemaGraph, mainHtml, assetPrefix = '' }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const safeDesc = fitMetaDescription(description, 158);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(safeDesc)}">
  <meta name="author" content="TuneIn Cinema & Jazz">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${escHtml(canonicalUrl)}">

  <!-- Open Graph / Redes Sociales (PNG 1200x630) -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="TuneIn Cinema & Jazz">
  <meta property="og:url" content="${escHtml(canonicalUrl)}">
  <meta property="og:title" content="${escHtml(title)}">
  <meta property="og:description" content="${escHtml(safeDesc)}">
  <meta property="og:image" content="${OG_IMAGE_URL}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escHtml(title)}">
  <meta property="og:locale" content="es_ES">

  <!-- Twitter / X Cards -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escHtml(title)}">
  <meta name="twitter:description" content="${escHtml(safeDesc)}">
  <meta name="twitter:image" content="${OG_IMAGE_URL}">

  <link rel="manifest" href="${assetPrefix}manifest.webmanifest">
  <meta name="theme-color" content="#080b12">
  <link rel="icon" type="image/svg+xml" href="${assetPrefix}assets/icons/icon-192.svg">
  <link rel="stylesheet" href="${assetPrefix}style.css">
  <script defer src="/_vercel/insights/script.js"></script>

  <script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': schemaGraph }, null, 2)}
  </script>
</head>
<body class="seo-subpage-body">
  <header class="main-header">
    <div class="header-container">
      <a href="/" class="brand-wrapper" aria-label="Volver a TuneIn Cinema & Jazz">
        <div class="brand-logo-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"></path>
            <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"></path>
            <circle cx="12" cy="12" r="2.5"></circle>
            <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"></path>
            <path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"></path>
          </svg>
        </div>
        <div>
          <span class="brand-title">TuneIn</span>
          <span class="brand-subtitle">Cinema &amp; Jazz PWA</span>
        </div>
      </a>
      <nav class="subpage-nav" aria-label="Navegación principal">
        <a href="/" class="subpage-nav-link">🏠 Reproductor</a>
        <a href="/bandas-sonoras.html" class="subpage-nav-link">🎬 Bandas Sonoras</a>
        <a href="/jazz.html" class="subpage-nav-link">🎷 Jazz</a>
      </nav>
    </div>
  </header>

  <main class="main-content seo-subpage-main">
${mainHtml}
  </main>
</body>
</html>
`;
}

/**
 * Paso 2: Genera páginas de categoría con texto editorial único (/bandas-sonoras.html y /jazz.html).
 */
function generateCategoryPages() {
  const categories = [
    {
      filename: 'bandas-sonoras.html',
      title: 'Radio Online de Bandas Sonoras y Música de Cine en Directo — TuneIn Cinema & Jazz',
      description: 'Escucha gratis las mejores emisoras online de bandas sonoras de cine, series y videojuegos 24/7 sin anuncios: 0N Movies, Cinemix, Radio Clásica y más.',
      h1: 'Radio Online de <span>Bandas Sonoras</span> y Música de Cine en Directo',
      tag: 'Categoría Especializada · Bandas Sonoras (BSO)',
      intro1: 'Explora nuestra selección curada de emisoras de radio online dedicadas exclusivamente a las bandas sonoras originales (BSO), suites sinfónicas de Hollywood, cine europeo, series de televisión y videojuegos. Todas las señales están verificadas para reproducción directa sin registros ni anuncios previos.',
      intro2: 'Desde clásicos inmortales de John Williams, Ennio Morricone y Jerry Goldsmith hasta composiciones contemporáneas de Hans Zimmer, Howard Shore o Alexandre Desplat, además de espacios españoles dedicados al séptimo arte en RNE y Radio Klara Valencia.',
      stations: STATIONS.filter((s) => (s.categories ? s.categories.includes('soundtrack') : s.category === 'soundtrack')),
      otherLink: { href: '/jazz.html', label: '🎷 Explorar Emisoras de Jazz, Bebop y Swing →' }
    },
    {
      filename: 'jazz.html',
      title: 'Radio Online de Jazz, Bebop, Swing y Lounge en Directo — TuneIn Cinema & Jazz',
      description: 'Sintoniza gratis emisoras de jazz en directo sin publicidad: Jazz Radio BCN, TSF Jazz París, JazzRadio Berlin, Smooth Jazz Lounge, Acid Jazz y Bebop.',
      h1: 'Radio Online de <span>Jazz</span>, Bebop, Swing y Lounge en Directo',
      tag: 'Categoría Especializada · Jazz Internacional & Español',
      intro1: 'Sintoniza gratis y en directo una cuidada colección de emisoras especializadas en jazz acústico, swing, bebop histórico, smooth jazz, rare groove y jazz contemporáneo transmitiendo 24 horas desde Barcelona, París, Berlín, Lyon, Londres, Nueva York y Valencia.',
      intro2: 'Disfruta de grandes maestros como Miles Davis, John Coltrane, Billie Holiday, Duke Ellington y Dave Brubeck junto a nuevas propuestas vocales e instrumentales, con temporizador de apagado e identificador acústico de temas integrado.',
      stations: STATIONS.filter((s) => (s.categories ? s.categories.includes('jazz') : s.category === 'jazz')),
      otherLink: { href: '/bandas-sonoras.html', label: '🎬 Explorar Emisoras de Bandas Sonoras y Cine →' }
    }
  ];

  categories.forEach((cat) => {
    const cardsHtml = cat.stations
      .map(
        (s) => `
      <article class="station-card">
        <div class="station-card-media">
          <img src="${escHtml(s.logo)}" alt="${escHtml(buildStationAlt(s))}" class="station-logo" loading="lazy" />
          ${s.isSpanish ? '<span class="spain-badge">España</span>' : ''}
        </div>
        <div class="station-card-info">
          <h2 class="station-name">${escHtml(s.name)}</h2>
          <p class="station-dial">${escHtml(s.dial)} · ${escHtml(s.country)}</p>
          <p class="station-genre-tag">${escHtml(s.genre)}</p>
          <p class="station-desc">${escHtml(s.description)}</p>
          <div class="subpage-card-actions">
            <a href="/#${escHtml(s.id)}" class="subpage-play-cta">▶ Escuchar en directo</a>
            <a href="/emisoras/${escHtml(s.id)}.html" class="station-detail-link">Ver ficha →</a>
          </div>
        </div>
      </article>`
      )
      .join('\n');

    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Ruta de navegación">
      <a href="/">Inicio</a> <span aria-hidden="true">/</span> <span>${escHtml(cat.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(cat.tag)}</span>
      <h1 class="hero-title">${cat.h1}</h1>
      <p class="hero-desc">${escHtml(cat.intro1)}</p>
      <p class="hero-desc" style="margin-top: 0.75rem;">${escHtml(cat.intro2)}</p>
      <div class="subpage-hero-actions">
        <a href="/" class="subpage-play-cta">🎧 Abrir Reproductor Principal</a>
        <a href="${cat.otherLink.href}" class="subpage-secondary-cta">${cat.otherLink.label}</a>
      </div>
    </section>

    <section class="catalog-section" aria-label="Listado de emisoras">
      <div class="group-grid">
${cardsHtml}
      </div>
    </section>`;

    const schemaGraph = [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/${cat.filename}#page`,
        url: `${SITE_URL}/${cat.filename}`,
        name: cat.title,
        description: fitMetaDescription(cat.description, 158),
        inLanguage: 'es'
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: cat.tag, item: `${SITE_URL}/${cat.filename}` }
        ]
      },
      {
        '@type': 'ItemList',
        numberOfItems: cat.stations.length,
        itemListElement: cat.stations.map((s, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: s.name,
          url: `${SITE_URL}/emisoras/${s.id}.html`
        }))
      }
    ];

    const pageHtml = renderSubpageLayout({
      title: cat.title,
      description: cat.description,
      canonicalPath: `/${cat.filename}`,
      schemaGraph,
      mainHtml
    });

    fs.writeFileSync(path.join(ROOT_DIR, cat.filename), pageHtml, 'utf8');
    fs.writeFileSync(path.join(PUBLIC_DIR, cat.filename), pageHtml, 'utf8');
  });

  console.log('[SSG] Generadas 2 páginas de categoría: bandas-sonoras.html y jazz.html.');
}

/**
 * Paso 3: Genera una página indexable con texto único para cada una de las 19 emisoras.
 */
function generateStationPages() {
  const rootEmisorasDir = path.join(ROOT_DIR, 'emisoras');
  const publicEmisorasDir = path.join(PUBLIC_DIR, 'emisoras');
  fs.mkdirSync(rootEmisorasDir, { recursive: true });
  fs.mkdirSync(publicEmisorasDir, { recursive: true });

  STATIONS.forEach((station) => {
    const isSoundtrack = station.group === 'soundtrack';
    const catPath = isSoundtrack ? '/bandas-sonoras.html' : '/jazz.html';
    const catName = isSoundtrack ? 'Bandas Sonoras & Cine' : 'Jazz, Bebop & Swing';
    const locationText = station.city && station.city !== 'Global'
      ? `${station.city} (${station.country})`
      : station.country;

    const pageTitle = `Escuchar ${station.name} (${station.dial}) en Directo — TuneIn Cinema & Jazz`;
    const metaDesc = fitMetaDescription(
      `Escucha ${station.name} en directo online gratis (${station.dial}, ${locationText}). ${station.genre}. ${station.description}`,
      156
    );

    const protocolLabel = station.protocol === 'hls'
      ? 'HLS Adaptativo (.m3u8) en alta definición'
      : 'Streaming directo MP3/AAC de baja latencia';

    const metadataInfo = station.hasLiveMetadata
      ? 'Esta emisora dispone de metadatos digitales en tiempo real conectados a nuestro proxy sin CORS, mostrando título, compositor y carátula oficial al instante.'
      : station.isAnalog
        ? 'Al ser una emisora de señal analógica/FM tradicional, incluye guía de programación EPG en horario de España y soporte para el identificador acústico tipo Shazam.'
        : 'Compatible con nuestro identificador acústico integrado tipo AHA Music y Shazam para descubrir al momento la canción y compositor que están sonando.';

    const relatedStations = STATIONS.filter((s) => s.group === station.group && s.id !== station.id).slice(0, 6);

    const inlineAudioHtml = station.protocol === 'mp3'
      ? `
        <div class="station-inline-player">
          <p class="station-inline-label">Reproducción rápida directa (${escHtml(station.name)}):</p>
          <audio controls preload="none" src="${escHtml(station.streamUrl)}" class="station-native-audio">
            Tu navegador no soporta audio HTML5.
          </audio>
        </div>`
      : '';

    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Ruta de navegación">
      <a href="/">Inicio</a> <span aria-hidden="true">/</span>
      <a href="${catPath}">${escHtml(catName)}</a> <span aria-hidden="true">/</span>
      <span>${escHtml(station.name)}</span>
    </nav>

    <article class="station-detail-hero">
      <div class="station-detail-media">
        <img src="../${escHtml(station.logo)}" alt="${escHtml(buildStationAlt(station))}" class="station-detail-logo" />
      </div>
      <div class="station-detail-content">
        <span class="hero-tag">${escHtml(catName)} · ${escHtml(locationText)}</span>
        <h1 class="hero-title">Escuchar <span>${escHtml(station.name)}</span> en Directo Online</h1>
        <p class="hero-desc">${escHtml(station.description)}</p>
        <p class="station-detail-extra">${escHtml(metadataInfo)}</p>

        <dl class="station-specs-grid">
          <div class="spec-item"><dt>Dial / Referencia</dt><dd>${escHtml(station.dial)}</dd></div>
          <div class="spec-item"><dt>Género Musical</dt><dd>${escHtml(station.genre)}</dd></div>
          <div class="spec-item"><dt>Ubicación</dt><dd>${escHtml(locationText)}</dd></div>
          <div class="spec-item"><dt>Señal de Audio</dt><dd>${escHtml(protocolLabel)}</dd></div>
        </dl>

        <div class="subpage-hero-actions">
          <a href="/#${escHtml(station.id)}" class="subpage-play-cta">▶ Abrir ${escHtml(station.name)} en el Reproductor Completo</a>
          ${station.website ? `<a href="${escHtml(station.website)}" target="_blank" rel="noopener noreferrer" class="subpage-secondary-cta">🌐 Web Oficial de la Emisora</a>` : ''}
        </div>
        ${inlineAudioHtml}
      </div>
    </article>

    <section class="related-stations-section" aria-labelledby="related-heading">
      <div class="section-title-wrap">
        <h2 class="section-title" id="related-heading">Otras Emisoras Recomendadas de ${escHtml(catName)}</h2>
      </div>
      <div class="related-links-grid">
        ${relatedStations
          .map(
            (rel) => `
          <a href="/emisoras/${escHtml(rel.id)}.html" class="related-station-pill">
            <img src="../${escHtml(rel.logo)}" alt="${escHtml(buildStationAlt(rel))}" class="related-pill-logo" loading="lazy" />
            <div>
              <strong>${escHtml(rel.name)}</strong>
              <span>${escHtml(rel.dial)}</span>
            </div>
          </a>`
          )
          .join('\n')}
      </div>
    </section>`;

    const schemaGraph = [
      {
        '@type': 'RadioStation',
        '@id': `${SITE_URL}/emisoras/${station.id}.html#station`,
        name: station.name,
        url: `${SITE_URL}/emisoras/${station.id}.html`,
        sameAs: station.website || undefined,
        description: station.description,
        genre: station.genre,
        image: `${SITE_URL}/${station.logo}`,
        areaServed: locationText
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: catName, item: `${SITE_URL}${catPath}` },
          { '@type': 'ListItem', position: 3, name: station.name, item: `${SITE_URL}/emisoras/${station.id}.html` }
        ]
      }
    ];

    const html = renderSubpageLayout({
      title: pageTitle,
      description: metaDesc,
      canonicalPath: `/emisoras/${station.id}.html`,
      schemaGraph,
      mainHtml,
      assetPrefix: '../'
    });

    fs.writeFileSync(path.join(rootEmisorasDir, `${station.id}.html`), html, 'utf8');
    fs.writeFileSync(path.join(publicEmisorasDir, `${station.id}.html`), html, 'utf8');
  });

  console.log(`[SSG] Generadas ${STATIONS.length} fichas individuales en /emisoras/*.html.`);
}

/**
 * Paso 4: Genera el sitemap.xml completo incluyendo home, categorías y las 19 fichas de emisoras.
 */
function generateSitemapXml() {
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'daily', includeImage: true },
    { loc: `${SITE_URL}/bandas-sonoras.html`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${SITE_URL}/jazz.html`, priority: '0.9', changefreq: 'weekly' },
    ...STATIONS.map((s) => ({
      loc: `${SITE_URL}/emisoras/${s.id}.html`,
      priority: '0.8',
      changefreq: 'weekly'
    }))
  ];

  const entriesXml = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${
        u.includeImage
          ? `
    <image:image>
      <image:loc>${OG_IMAGE_URL}</image:loc>
      <image:title>TuneIn Cinema &amp; Jazz — Radio Online de Bandas Sonoras y Jazz</image:title>
      <image:caption>Emisoras de música de cine, bandas sonoras y jazz en directo con identificador acústico</image:caption>
    </image:image>`
          : ''
      }
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entriesXml}
</urlset>
`;

  fs.writeFileSync(path.join(ROOT_DIR, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), xml, 'utf8');
  console.log(`[SSG] sitemap.xml actualizado con ${urls.length} URLs indexables.`);
}

// Ejecutar pipeline completo SSG
prerenderIndexHtml();
generateCategoryPages();
generateStationPages();
generateSitemapXml();
