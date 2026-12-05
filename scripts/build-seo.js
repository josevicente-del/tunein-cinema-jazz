/**
 * @file scripts/build-seo.js
 * @description Generador SSG (Static Site Generation) multilingüe (ES / EN) para TuneIn Cinema & Jazz.
 * Genera automáticamente:
 * 1. Pre-renderizado SSG en index.html (ES) y en/index.html (EN) con etiquetas hreflang recíprocas.
 * 2. Páginas de categoría ES y EN (/bandas-sonoras.html <-> /en/soundtracks.html, /jazz.html <-> /en/jazz.html).
 * 3. Páginas de confianza E-E-A-T: Privacidad (/privacidad.html <-> /en/privacy.html) y Contacto (/contacto.html <-> /en/contact.html).
 * 4. 19 fichas individuales de emisora (/emisoras/<id>.html) con Schema RadioStation y enlazado interno.
 * 5. sitemap.xml completo con anotaciones xhtml:link hreflang e imagen social PNG 1200x630.
 */

const fs = require('fs');
const path = require('path');
const { STATIONS, STATION_GROUPS } = require('../js/stations.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_URL = 'https://tunein-cinema-jazz.vercel.app';
const OG_IMAGE_URL = `${SITE_URL}/assets/og-image.png`;
const TODAY = new Date().toISOString().split('T')[0];

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fitMetaDescription(text, maxLen = 156) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 110 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–]+$/, '') + '.';
}

function buildStationAlt(station, lang = 'es') {
  const location = station.city && station.city !== 'Global' ? station.city : (station.country || '');
  const prefix = lang === 'en' ? 'Logo of' : 'Logo de';
  return `${prefix} ${station.name}${location ? ' ' + location : ''}`.replace(/\s+/g, ' ').trim();
}

function renderStaticStationCard(station, isCompact = false, lang = 'es') {
  const is0NMovies = station.id === 'movies-on-radio';
  const altText = escHtml(buildStationAlt(station, lang));
  const detailHref = `/emisoras/${station.id}.html`;
  const spainLabel = lang === 'en' ? 'Spain' : 'España';
  const playLabel = lang === 'en' ? `Play ${station.name}` : `Reproducir ${station.name}`;
  const favLabel = lang === 'en' ? 'Favorite' : 'Favorito';
  const detailLabel = lang === 'en' ? 'Station page →' : 'Ficha de la emisora →';

  return `
      <article class="station-card" data-id="${escHtml(station.id)}">
        <div class="station-card-media">
          <img src="/${escHtml(station.logo)}" alt="${altText}" class="station-logo" width="320" height="180" loading="lazy" />
          <div class="station-overlay">
            <button class="play-overlay-btn" aria-label="${escHtml(playLabel)}" data-action="play" data-id="${escHtml(station.id)}">▶</button>
          </div>
          <button class="fav-btn" aria-label="${favLabel}" data-action="fav" data-id="${escHtml(station.id)}">★</button>
          ${is0NMovies ? '<span class="soundtrack-lead-badge">★ 24/7 BSO</span>' : ''}
          ${station.isSpanish ? `<span class="spain-badge">${spainLabel}</span>` : ''}
        </div>
        <div class="station-card-info">
          <div class="station-card-header">
            <h3 class="station-name">${escHtml(station.name)}</h3>
          </div>
          <p class="station-dial">${escHtml(station.dial)}</p>
          <p class="station-genre-tag">${escHtml(station.genre)}</p>
          ${!isCompact ? `<p class="station-desc">${escHtml(station.description)}</p>` : ''}
          <a href="${detailHref}" class="station-detail-link" data-action="detail">${detailLabel}</a>
        </div>
      </article>`.trim();
}

function replaceMarkerBlock(html, markerName, content) {
  const startTag = `<!-- SSG:${markerName}_START -->`;
  const endTag = `<!-- SSG:${markerName}_END -->`;
  const startIdx = html.indexOf(startTag);
  const endIdx = html.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1) {
    throw new Error(`No se encontraron marcadores SSG para ${markerName}`);
  }
  return html.slice(0, startIdx + startTag.length) + '\n' + content + '\n        ' + html.slice(endIdx);
}

function writeBoth(relPath, content) {
  const rootDest = path.join(ROOT_DIR, relPath);
  const pubDest = path.join(PUBLIC_DIR, relPath);
  fs.mkdirSync(path.dirname(rootDest), { recursive: true });
  fs.mkdirSync(path.dirname(pubDest), { recursive: true });
  fs.writeFileSync(rootDest, content, 'utf8');
  fs.writeFileSync(pubDest, content, 'utf8');
}

function buildCatalogHtml(lang = 'es') {
  return STATION_GROUPS.map((grp) => {
    const grpStations = STATIONS.filter((s) => s.group === grp.id);
    if (grpStations.length === 0) return '';
    const title =
      lang === 'en'
        ? grp.id === 'soundtrack'
          ? '🎬 Film Scores & Cinema Music'
          : '🎷 Jazz, Bebop, Swing & Lounge'
        : grp.title;
    const subtitle =
      lang === 'en'
        ? grp.id === 'soundtrack'
          ? 'Cinematic scores, Hollywood classics, symphonic composers, and curated sessions'
          : 'Acoustic jazz masters, cosmopolitan swing, smooth jazz, and rare groove'
        : grp.subtitle;
    const countLabel = lang === 'en' ? `${grpStations.length} stations` : `${grpStations.length} emisoras`;

    return `
        <div class="group-section-wrapper" id="group-${escHtml(grp.id)}">
          <div class="group-header">
            <div class="group-title-wrap">
              <h3 class="group-title">${escHtml(title)}</h3>
              <p class="group-subtitle">${escHtml(subtitle)}</p>
            </div>
            <span class="group-counter-pill">${countLabel}</span>
          </div>
          <div class="group-grid">
            ${grpStations.map((s) => renderStaticStationCard(s, false, lang)).join('\n')}
          </div>
        </div>`.trim();
  }).join('\n');
}

/**
 * Paso 1: Pre-renderiza index.html (ES) y genera /en/index.html (EN) con hreflang recíprocos.
 */
function prerenderHomepages() {
  const indexPath = path.join(ROOT_DIR, 'index.html');
  let esHtml = fs.readFileSync(indexPath, 'utf8');

  const esFeatured = STATIONS.filter((s) => s.isFeatured)
    .map((s) => renderStaticStationCard(s, true, 'es'))
    .join('\n');
  const esCatalog = buildCatalogHtml('es');
  const footerStations = STATIONS.map(
    (s) => `<li><a href="/emisoras/${escHtml(s.id)}.html">${escHtml(s.name)}</a></li>`
  ).join('\n            ');

  esHtml = replaceMarkerBlock(esHtml, 'FEATURED', esFeatured);
  esHtml = replaceMarkerBlock(esHtml, 'CATALOG', esCatalog);
  esHtml = replaceMarkerBlock(esHtml, 'FOOTER_STATIONS', footerStations);

  // Actualizar JSON-LD ItemList en portada ES
  const ldStartMarker = '<script type="application/ld+json">';
  const ldStart = esHtml.indexOf(ldStartMarker);
  const ldEnd = esHtml.indexOf('</script>', ldStart);
  if (ldStart !== -1 && ldEnd !== -1) {
    const schemaObj = JSON.parse(esHtml.slice(ldStart + ldStartMarker.length, ldEnd).trim());
    schemaObj['@graph'] = schemaObj['@graph'].filter((n) => n['@type'] !== 'ItemList');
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
    const pretty = JSON.stringify(schemaObj, null, 2)
      .split('\n')
      .map((l) => '  ' + l)
      .join('\n');
    esHtml = esHtml.slice(0, ldStart + ldStartMarker.length) + '\n' + pretty + '\n  ' + esHtml.slice(ldEnd);
  }

  writeBoth('index.html', esHtml);

  // Construir versión SSG nativa en inglés (/en/index.html)
  const enFeatured = STATIONS.filter((s) => s.isFeatured)
    .map((s) => renderStaticStationCard(s, true, 'en'))
    .join('\n');
  const enCatalog = buildCatalogHtml('en');

  const enSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}/en/#webapp`,
        name: 'TuneIn Cinema & Jazz',
        url: `${SITE_URL}/en/`,
        inLanguage: 'en',
        description: 'Free ad-free live online radio PWA for film soundtracks, movie scores, and classic jazz with built-in Shazam song identifier and sleep timer.',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }
      },
      {
        '@type': 'RadioBroadcastService',
        '@id': `${SITE_URL}/en/#radioservice`,
        name: 'TuneIn Cinema & Jazz Live Radio',
        serviceType: 'Internet Radio',
        areaServed: 'Worldwide',
        inLanguage: ['en', 'es', 'fr'],
        genre: ['Film Scores', 'Soundtracks', 'Jazz', 'Classical Music', 'Bebop', 'Swing']
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/en/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Which film soundtrack radio stations are available online?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'You can stream 24/7 movie, TV, and video game score stations including 0N Movies on Radio, StreamingSoundtracks.com, CINEMUSIC Radio France, Cinemix Radio, Soundtrack Radio Station, Cinema Radio Madrid, Radio Clásica (RNE), and Radio Klara Valencia.'
            }
          },
          {
            '@type': 'Question',
            name: 'How can I identify a song currently playing on the radio?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Digital stations automatically display live song titles, composers, and cover art. For analog stations, tap Listen & Identify Now (AHA Music & Shazam acoustic engine) to detect any track in seconds.'
            }
          },
          {
            '@type': 'Question',
            name: 'Which live jazz radio stations can I listen to for free?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Listen to Jazz Radio BCN (Barcelona), TSF Jazz Paris, JazzRadio 106.8 Berlin, Instrumental Jazz, Smooth Jazz Lounge, 100% Acid Jazz, Jazz Radio Classic, and Adroit Jazz Underground.'
            }
          },
          {
            '@type': 'Question',
            name: 'Is it free and can I install it as a mobile app?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, TuneIn Cinema & Jazz is 100% free, ad-free, and installable as a Progressive Web App (PWA) on Android, iOS, and desktop with a built-in Sleep Timer.'
            }
          }
        ]
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/en/#station-list`,
        name: 'Live Film Soundtrack & Jazz Radio Stations',
        numberOfItems: STATIONS.length,
        itemListElement: STATIONS.map((s, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: s.name,
          url: `${SITE_URL}/emisoras/${s.id}.html`
        }))
      }
    ]
  };

  let enHtml = esHtml
    .replace('<html lang="es">', '<html lang="en">')
    .replace(
      /<title>[\s\S]*?<\/title>/,
      '<title>TuneIn Cinema & Jazz — Live Film Soundtracks & Jazz Online Radio</title>'
    )
    .replace(
      /<meta name="description" content="[^"]+">/,
      '<meta name="description" content="Listen free to live film soundtracks, movie scores, and classic jazz online radio with zero pre-roll ads. Built-in Shazam song identifier & sleep timer.">'
    )
    .replace(
      /<link rel="canonical" href="[^"]+">/,
      `<link rel="canonical" href="${SITE_URL}/en/">`
    )
    .replace(
      /<meta property="og:url" content="[^"]+">/,
      `<meta property="og:url" content="${SITE_URL}/en/">`
    )
    .replace(
      /<meta property="og:title" content="[^"]+">/,
      '<meta property="og:title" content="TuneIn Cinema & Jazz — Live Film Soundtracks & Jazz Online Radio">'
    )
    .replace(
      /<meta property="og:description" content="[^"]+">/,
      '<meta property="og:description" content="Ad-free live online radio stations dedicated to Film Soundtracks (OST) and Jazz, with a built-in free Shazam song identifier.">'
    )
    .replace('<meta property="og:locale" content="es_ES">', '<meta property="og:locale" content="en_US">')
    .replace('<meta property="og:locale:alternate" content="en_US">', '<meta property="og:locale:alternate" content="es_ES">')
    .replace(
      /<meta name="twitter:title" content="[^"]+">/,
      '<meta name="twitter:title" content="TuneIn Cinema & Jazz — Live Film Soundtracks & Jazz Online Radio">'
    )
    .replace(
      /<meta name="twitter:description" content="[^"]+">/,
      '<meta name="twitter:description" content="Ad-free movie soundtrack and jazz radio streaming with built-in Shazam acoustic identifier and sleep timer.">'
    )
    .replace(
      '<a href="/" hreflang="es" class="lang-opt is-active" data-lang="es">ES</a>',
      '<a href="/" hreflang="es" class="lang-opt" data-lang="es">ES</a>'
    )
    .replace(
      '<a href="/en/" hreflang="en" class="lang-opt" data-lang="en">EN</a>',
      '<a href="/en/" hreflang="en" class="lang-opt is-active" data-lang="en">EN</a>'
    )
    .replace(
      'Radio Online de <span>Bandas Sonoras</span> y <span>Jazz</span> en Directo',
      'Live <span>Film Soundtracks</span> &amp; <span>Jazz</span> Online Radio'
    )
    .replace(
      'Colección Exclusiva de Emisoras',
      'Exclusive Curated Radio Collection'
    )
    .replace('Emisoras Destacadas', 'Featured Stations')
    .replace('Dial Completo de Transmisión', 'Full Broadcast Dial')
    .replace('Preguntas Frecuentes', 'Frequently Asked Questions')
    .replace('Guía rápida sobre nuestras emisoras de cine, jazz e identificador', 'Quick guide to our film score, jazz stations, and acoustic identifier')
    .replace('¿Qué emisoras de bandas sonoras hay online?', 'Which film soundtrack radio stations are available online?')
    .replace(
      'Puedes sintonizar gratis y en directo emisoras dedicadas 24/7 a música de cine, series y videojuegos como <strong>0N Movies on Radio</strong>, <strong>StreamingSoundtracks.com</strong>, <strong>CINEMUSIC Radio Francia</strong>, <strong>Cinemix Radio</strong>, <strong>Soundtrack Radio Station</strong>, <strong>Cinema Radio Madrid</strong>, <strong>La música y el cine (RNE)</strong>, <strong>Radio Clásica (RNE)</strong> y las franjas de BSO de <strong>Radio Klara Valencia</strong>.',
      'You can stream free 24/7 movie, TV, and video game score stations including <strong>0N Movies on Radio</strong>, <strong>StreamingSoundtracks.com</strong>, <strong>CINEMUSIC Radio France</strong>, <strong>Cinemix Radio</strong>, <strong>Soundtrack Radio Station</strong>, <strong>Cinema Radio Madrid</strong>, <strong>La música y el cine (RNE)</strong>, <strong>Radio Clásica (RNE)</strong>, and film score specials on <strong>Radio Klara Valencia</strong>.'
    )
    .replace('¿Cómo identificar una canción que suena en la radio?', 'How can I identify a song currently playing on the radio?')
    .replace(
      'Las emisoras digitales muestran automáticamente el título, compositor y carátula oficial sin bloqueos. Si suena una canción en una emisora analógica o sin metadatos, pulsa el botón <strong>Escuchar e Identificar Ahora</strong> (motor acústico tipo AHA Music y Shazam) para detectarla al instante y abrirla en Spotify o YouTube.',
      'Digital stations automatically display song titles, composers, and official artwork without CORS blocks. If a track plays on an analog or metadata-free station, click <strong>Listen &amp; Identify Now</strong> (AHA Music &amp; Shazam acoustic engine) to detect it in seconds and open it on Spotify or YouTube.'
    )
    .replace('¿Qué emisoras de jazz en directo se pueden escuchar gratis?', 'Which live jazz radio stations can I listen to for free?')
    .replace(
      'Dispones de radios especializadas en jazz clásico, bebop, swing, smooth y acid jazz como <strong>Jazz Radio BCN (Barcelona)</strong>, <strong>TSF Jazz París</strong>, <strong>JazzRadio 106.8 Berlin</strong>, <strong>Instrumental Jazz</strong>, <strong>Smooth Jazz Lounge</strong>, <strong>100% Acid Jazz</strong>, <strong>Jazz Radio Classic</strong>, <strong>Adroit Jazz Underground</strong> y <strong>Radio Klara</strong>.',
      'Enjoy curated classic jazz, bebop, swing, smooth, and acid jazz stations including <strong>Jazz Radio BCN (Barcelona)</strong>, <strong>TSF Jazz Paris</strong>, <strong>JazzRadio 106.8 Berlin</strong>, <strong>Instrumental Jazz</strong>, <strong>Smooth Jazz Lounge</strong>, <strong>100% Acid Jazz</strong>, <strong>Jazz Radio Classic</strong>, <strong>Adroit Jazz Underground</strong>, and <strong>Radio Klara</strong>.'
    )
    .replace('¿Es gratis y se puede instalar como aplicación en el móvil?', 'Is it free and can I install it as a mobile app?')
    .replace(
      'Sí, es 100% gratuita, sin registro ni anuncios previos. Al ser una <strong>Progressive Web App (PWA)</strong>, puedes instalarla en Android, iOS o escritorio desde el botón <em>Instalar App</em> o el menú de tu navegador, e incluye temporizador de apagado automático (Sleep Timer).',
      'Yes, it is 100% free with no registration or pre-roll ads. As a <strong>Progressive Web App (PWA)</strong>, you can install it on Android, iOS, or desktop using the <em>Install App</em> button or your browser menu, and it includes an independent Sleep Timer.'
    )
    .replace('Directorio por Género', 'Browse by Genre')
    .replace('🎬 Emisoras de Bandas Sonoras &amp; Cine', '🎬 Film Soundtracks &amp; Cinema Radio')
    .replace('🎷 Emisoras de Jazz, Bebop &amp; Swing', '🎷 Jazz, Bebop &amp; Swing Radio')
    .replace('Información y Confianza', 'Information &amp; Trust')
    .replace('🔒 Política de Privacidad', '🔒 Privacy Policy')
    .replace('✉️ Contacto y Sugerencias', '✉️ Contact &amp; Feedback')
    .replace('Fichas de Emisoras en Directo', 'Live Station Directory')
    .replace('href="/bandas-sonoras.html"', 'href="/en/soundtracks.html"')
    .replace('href="/jazz.html"', 'href="/en/jazz.html"')
    .replace('href="/privacidad.html"', 'href="/en/privacy.html"')
    .replace('href="/contacto.html"', 'href="/en/contact.html"');

  enHtml = replaceMarkerBlock(enHtml, 'FEATURED', enFeatured);
  enHtml = replaceMarkerBlock(enHtml, 'CATALOG', enCatalog);

  const enLdStart = enHtml.indexOf(ldStartMarker);
  const enLdEnd = enHtml.indexOf('</script>', enLdStart);
  if (enLdStart !== -1 && enLdEnd !== -1) {
    const prettyEn = JSON.stringify(enSchema, null, 2)
      .split('\n')
      .map((l) => '  ' + l)
      .join('\n');
    enHtml = enHtml.slice(0, enLdStart + ldStartMarker.length) + '\n' + prettyEn + '\n  ' + enHtml.slice(enLdEnd);
  }

  writeBoth('en/index.html', enHtml);
  console.log(`[SSG] Portadas ES (index.html) y EN (en/index.html) pre-renderizadas con ${STATIONS.length} emisoras.`);
}

/**
 * Plantilla HTML compartida para subpáginas (categorías, emisoras, privacidad y contacto).
 */
function renderSubpageLayout({ lang = 'es', title, description, canonicalPath, alternates = [], schemaGraph, mainHtml }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const safeDesc = fitMetaDescription(description, 158);
  const isEn = lang === 'en';
  const homeUrl = isEn ? '/en/' : '/';
  const soundtracksUrl = isEn ? '/en/soundtracks.html' : '/bandas-sonoras.html';
  const jazzUrl = isEn ? '/en/jazz.html' : '/jazz.html';
  const privacyUrl = isEn ? '/en/privacy.html' : '/privacidad.html';
  const contactUrl = isEn ? '/en/contact.html' : '/contacto.html';

  const altEs = alternates.find((a) => a.lang === 'es');
  const altEn = alternates.find((a) => a.lang === 'en');
  const hreflangTags = alternates
    .map((a) => `  <link rel="alternate" hreflang="${a.lang}" href="${SITE_URL}${a.path}">`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(safeDesc)}">
  <meta name="author" content="TuneIn Cinema & Jazz">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${escHtml(canonicalUrl)}">
${hreflangTags}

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
  <meta property="og:locale" content="${isEn ? 'en_US' : 'es_ES'}">

  <!-- Twitter / X Cards -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escHtml(title)}">
  <meta name="twitter:description" content="${escHtml(safeDesc)}">
  <meta name="twitter:image" content="${OG_IMAGE_URL}">

  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#080b12">
  <link rel="icon" type="image/svg+xml" href="/assets/icons/icon-192.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="/style.css">
  <script defer src="/_vercel/insights/script.js"></script>

  <script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': schemaGraph }, null, 2)}
  </script>
</head>
<body class="seo-subpage-body">
  <header class="main-header">
    <div class="header-container">
      <a href="${homeUrl}" class="brand-wrapper" aria-label="TuneIn Cinema & Jazz">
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
      <nav class="subpage-nav" aria-label="${isEn ? 'Main navigation' : 'Navegación principal'}">
        <a href="${homeUrl}" class="subpage-nav-link">${isEn ? '🏠 Live Player' : '🏠 Reproductor'}</a>
        <a href="${soundtracksUrl}" class="subpage-nav-link">${isEn ? '🎬 Soundtracks' : '🎬 Bandas Sonoras'}</a>
        <a href="${jazzUrl}" class="subpage-nav-link">🎷 Jazz</a>
        <a href="${privacyUrl}" class="subpage-nav-link">${isEn ? '🔒 Privacy' : '🔒 Privacidad'}</a>
        <a href="${contactUrl}" class="subpage-nav-link">${isEn ? '✉️ Contact' : '✉️ Contacto'}</a>
        ${altEs && altEn ? `
        <span class="lang-toggle-btn">
          <a href="${altEs.path}" hreflang="es" class="lang-opt ${!isEn ? 'is-active' : ''}">ES</a>
          <span class="lang-sep">/</span>
          <a href="${altEn.path}" hreflang="en" class="lang-opt ${isEn ? 'is-active' : ''}">EN</a>
        </span>` : ''}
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
 * Paso 2: Genera páginas de categoría en español e inglés con hreflang recíprocos.
 */
function generateCategoryPages() {
  const soundtrackStations = STATIONS.filter((s) => (s.categories ? s.categories.includes('soundtrack') : s.category === 'soundtrack'));
  const jazzStations = STATIONS.filter((s) => (s.categories ? s.categories.includes('jazz') : s.category === 'jazz'));

  const pages = [
    {
      lang: 'es',
      relPath: 'bandas-sonoras.html',
      canonicalPath: '/bandas-sonoras.html',
      alternates: [
        { lang: 'es', path: '/bandas-sonoras.html' },
        { lang: 'en', path: '/en/soundtracks.html' },
        { lang: 'x-default', path: '/bandas-sonoras.html' }
      ],
      title: 'Radio Online de Bandas Sonoras y Música de Cine en Directo — TuneIn Cinema & Jazz',
      description: 'Escucha gratis las mejores emisoras online de bandas sonoras de cine, series y videojuegos 24/7 sin anuncios: 0N Movies, Cinemix, Radio Clásica y más.',
      h1: 'Radio Online de <span>Bandas Sonoras</span> y Música de Cine en Directo',
      tag: 'Categoría Especializada · Bandas Sonoras (BSO)',
      intro1: 'Explora nuestra selección curada de emisoras de radio online dedicadas exclusivamente a las bandas sonoras originales (BSO), suites sinfónicas de Hollywood, cine europeo, series de televisión y videojuegos. Todas las señales están verificadas para reproducción directa sin registros ni anuncios previos.',
      intro2: 'Desde clásicos inmortales de John Williams, Ennio Morricone y Jerry Goldsmith hasta composiciones contemporáneas de Hans Zimmer, Howard Shore o Alexandre Desplat, además de espacios españoles dedicados al séptimo arte en RNE y Radio Klara Valencia.',
      stations: soundtrackStations,
      homeHref: '/',
      homeCta: '🎧 Abrir Reproductor Principal',
      otherLink: { href: '/jazz.html', label: '🎷 Explorar Emisoras de Jazz, Bebop y Swing →' }
    },
    {
      lang: 'en',
      relPath: 'en/soundtracks.html',
      canonicalPath: '/en/soundtracks.html',
      alternates: [
        { lang: 'es', path: '/bandas-sonoras.html' },
        { lang: 'en', path: '/en/soundtracks.html' },
        { lang: 'x-default', path: '/bandas-sonoras.html' }
      ],
      title: 'Live Film Soundtracks & Movie Score Online Radio — TuneIn Cinema & Jazz',
      description: 'Stream free 24/7 movie, TV, and video game soundtrack radio stations with zero pre-roll ads: 0N Movies, StreamingSoundtracks, Cinemix, and more.',
      h1: 'Live <span>Film Soundtracks</span> &amp; Movie Score Online Radio',
      tag: 'Curated Category · Film Scores & OST',
      intro1: 'Discover our curated collection of live online radio stations dedicated exclusively to original motion picture soundtracks (OST), orchestral cinema suites, TV scores, and video game music. Every station streams directly without sign-ups or pre-roll ads.',
      intro2: 'Listen to iconic film composers including John Williams, Ennio Morricone, Hans Zimmer, Jerry Goldsmith, Howard Shore, and Alexandre Desplat 24/7, complete with real-time metadata and a free Shazam song identifier.',
      stations: soundtrackStations,
      homeHref: '/en/',
      homeCta: '🎧 Open Full Live Player',
      otherLink: { href: '/en/jazz.html', label: '🎷 Explore Live Jazz, Bebop & Swing Stations →' }
    },
    {
      lang: 'es',
      relPath: 'jazz.html',
      canonicalPath: '/jazz.html',
      alternates: [
        { lang: 'es', path: '/jazz.html' },
        { lang: 'en', path: '/en/jazz.html' },
        { lang: 'x-default', path: '/jazz.html' }
      ],
      title: 'Radio Online de Jazz, Bebop, Swing y Lounge en Directo — TuneIn Cinema & Jazz',
      description: 'Sintoniza gratis emisoras de jazz en directo sin publicidad: Jazz Radio BCN, TSF Jazz París, JazzRadio Berlin, Smooth Jazz Lounge, Acid Jazz y Bebop.',
      h1: 'Radio Online de <span>Jazz</span>, Bebop, Swing y Lounge en Directo',
      tag: 'Categoría Especializada · Jazz Internacional & Español',
      intro1: 'Sintoniza gratis y en directo una cuidada colección de emisoras especializadas en jazz acústico, swing, bebop histórico, smooth jazz, rare groove y jazz contemporáneo transmitiendo 24 horas desde Barcelona, París, Berlín, Lyon, Londres, Nueva York y Valencia.',
      intro2: 'Disfruta de grandes maestros como Miles Davis, John Coltrane, Billie Holiday, Duke Ellington y Dave Brubeck junto a nuevas propuestas vocales e instrumentales, con temporizador de apagado e identificador acústico de temas integrado.',
      stations: jazzStations,
      homeHref: '/',
      homeCta: '🎧 Abrir Reproductor Principal',
      otherLink: { href: '/bandas-sonoras.html', label: '🎬 Explorar Emisoras de Bandas Sonoras y Cine →' }
    },
    {
      lang: 'en',
      relPath: 'en/jazz.html',
      canonicalPath: '/en/jazz.html',
      alternates: [
        { lang: 'es', path: '/jazz.html' },
        { lang: 'en', path: '/en/jazz.html' },
        { lang: 'x-default', path: '/jazz.html' }
      ],
      title: 'Live Jazz, Bebop, Swing & Lounge Online Radio — TuneIn Cinema & Jazz',
      description: 'Listen free to curated live jazz radio stations ad-free: Jazz Radio BCN, TSF Jazz Paris, JazzRadio 106.8 Berlin, Smooth Jazz Lounge, Acid Jazz & Bebop.',
      h1: 'Live <span>Jazz</span>, Bebop, Swing &amp; Lounge Online Radio',
      tag: 'Curated Category · International & Spanish Jazz',
      intro1: 'Tune in free to handpicked live jazz radio stations streaming 24/7 acoustic jazz, swing, classic bebop, smooth lounge, and rare groove directly from Barcelona, Paris, Berlin, Lyon, London, New York, and Valencia.',
      intro2: 'Celebrate jazz legends like Miles Davis, John Coltrane, Billie Holiday, Duke Ellington, and Dave Brubeck alongside contemporary vocal and instrumental sessions, backed by our Sleep Timer and acoustic song identifier.',
      stations: jazzStations,
      homeHref: '/en/',
      homeCta: '🎧 Open Full Live Player',
      otherLink: { href: '/en/soundtracks.html', label: '🎬 Explore Live Film Soundtrack Stations →' }
    }
  ];

  pages.forEach((cat) => {
    const isEn = cat.lang === 'en';
    const cardsHtml = cat.stations
      .map(
        (s) => `
      <article class="station-card">
        <div class="station-card-media">
          <img src="/${escHtml(s.logo)}" alt="${escHtml(buildStationAlt(s, cat.lang))}" class="station-logo" width="320" height="180" loading="lazy" />
          ${s.isSpanish ? `<span class="spain-badge">${isEn ? 'Spain' : 'España'}</span>` : ''}
        </div>
        <div class="station-card-info">
          <h2 class="station-name">${escHtml(s.name)}</h2>
          <p class="station-dial">${escHtml(s.dial)} · ${escHtml(s.country)}</p>
          <p class="station-genre-tag">${escHtml(s.genre)}</p>
          <p class="station-desc">${escHtml(s.description)}</p>
          <div class="subpage-card-actions">
            <a href="${cat.homeHref}#${escHtml(s.id)}" class="subpage-play-cta">${isEn ? '▶ Listen live' : '▶ Escuchar en directo'}</a>
            <a href="/emisoras/${escHtml(s.id)}.html" class="station-detail-link">${isEn ? 'Station info →' : 'Ver ficha →'}</a>
          </div>
        </div>
      </article>`
      )
      .join('\n');

    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${cat.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(cat.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(cat.tag)}</span>
      <h1 class="hero-title">${cat.h1}</h1>
      <p class="hero-desc">${escHtml(cat.intro1)}</p>
      <p class="hero-desc" style="margin-top: 0.75rem;">${escHtml(cat.intro2)}</p>
      <div class="subpage-hero-actions">
        <a href="${cat.homeHref}" class="subpage-play-cta">${cat.homeCta}</a>
        <a href="${cat.otherLink.href}" class="subpage-secondary-cta">${cat.otherLink.label}</a>
      </div>
    </section>

    <section class="catalog-section" aria-label="${isEn ? 'Station directory' : 'Listado de emisoras'}">
      <div class="group-grid">
${cardsHtml}
      </div>
    </section>`;

    const schemaGraph = [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}${cat.canonicalPath}#page`,
        url: `${SITE_URL}${cat.canonicalPath}`,
        name: cat.title,
        description: fitMetaDescription(cat.description, 158),
        inLanguage: cat.lang
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${cat.homeHref}` },
          { '@type': 'ListItem', position: 2, name: cat.tag, item: `${SITE_URL}${cat.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      cat.relPath,
      renderSubpageLayout({
        lang: cat.lang,
        title: cat.title,
        description: cat.description,
        canonicalPath: cat.canonicalPath,
        alternates: cat.alternates,
        schemaGraph,
        mainHtml
      })
    );
  });

  console.log('[SSG] Generadas 4 páginas de categoría bilingües con hreflang.');
}

/**
 * Paso 3: Genera páginas de Privacidad y Contacto (ES y EN) para reforzar confianza (E-E-A-T).
 */
function generateTrustPages() {
  // 1. Privacidad ES
  writeBoth(
    'privacidad.html',
    renderSubpageLayout({
      lang: 'es',
      title: 'Política de Privacidad — TuneIn Cinema & Jazz',
      description: 'Política de privacidad de TuneIn Cinema & Jazz: sin cuentas de usuario, uso estrictamente manual del micrófono y almacenamiento local transparente.',
      canonicalPath: '/privacidad.html',
      alternates: [
        { lang: 'es', path: '/privacidad.html' },
        { lang: 'en', path: '/en/privacy.html' },
        { lang: 'x-default', path: '/privacidad.html' }
      ],
      schemaGraph: [
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/privacidad.html#page`,
          url: `${SITE_URL}/privacidad.html`,
          name: 'Política de Privacidad — TuneIn Cinema & Jazz',
          inLanguage: 'es'
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Política de Privacidad', item: `${SITE_URL}/privacidad.html` }
          ]
        }
      ],
      mainHtml: `
    <nav class="seo-breadcrumb" aria-label="Ruta de navegación">
      <a href="/">Inicio</a> <span aria-hidden="true">/</span> <span>Política de Privacidad</span>
    </nav>
    <article class="legal-card">
      <h1 class="hero-title" style="margin-bottom: 0.25rem;">Política de <span>Privacidad</span></h1>
      <p><strong>Última actualización:</strong> ${TODAY}. En <strong>TuneIn Cinema &amp; Jazz</strong> respetamos tu privacidad al máximo. Esta aplicación es gratuita, no requiere registro ni recopila datos personales identificables.</p>

      <h2>1. Almacenamiento local del navegador (sin cookies publicitarias)</h2>
      <p>Utilizamos únicamente <code>localStorage</code> y <code>sessionStorage</code> en tu propio dispositivo para recordar tus preferencias técnicas:</p>
      <ul>
        <li>Emisoras marcadas como favoritas y nivel de volumen del reproductor.</li>
        <li>Idioma preferido (ES / EN) e historial local de canciones identificadas.</li>
        <li>Estado del temporizador de apagado (Sleep Timer) y tiempo acumulado de escucha.</li>
      </ul>

      <h2>2. Uso del micrófono en el Identificador Acústico</h2>
      <p>El acceso al micrófono <strong>nunca se activa en segundo plano</strong>. Solo se solicita permiso cuando pulsas explícitamente el botón manual del Identificador Acústico y la emisora no dispone de muestreo digital directo. El fragmento de audio de 5 segundos se procesa de forma efímera para reconocer la pista musical y <strong>no se almacena ni se asocia a ningún usuario</strong>.</p>

      <h2>3. Servicios externos y analítica agregada</h2>
      <ul>
        <li><strong>Streams de radio:</strong> Al reproducir una emisora, tu navegador se conecta directamente al servidor de audio de dicha radio.</li>
        <li><strong>Vercel Web Analytics:</strong> Utilizamos métricas agregadas y anónimas sin cookies invasivas para medir rendimiento y estabilidad.</li>
        <li><strong>Donaciones voluntarias (PayPal):</strong> Si decides apoyar el mantenimiento mediante PayPal, el pago se gestiona íntegramente en la plataforma segura de PayPal bajo su propia política de privacidad.</li>
      </ul>

      <h2>4. Contacto sobre privacidad</h2>
      <p>Si tienes cualquier duda sobre privacidad o derechos de emisión, puedes escribir directamente a <a href="mailto:josevicente@gmail.com">josevicente@gmail.com</a> o visitar nuestra <a href="/contacto.html">página de contacto</a>.</p>
    </article>`
    })
  );

  // 2. Privacy EN
  writeBoth(
    'en/privacy.html',
    renderSubpageLayout({
      lang: 'en',
      title: 'Privacy Policy — TuneIn Cinema & Jazz',
      description: 'Privacy policy of TuneIn Cinema & Jazz: no user registration, strictly on-demand microphone access, and transparent local browser storage.',
      canonicalPath: '/en/privacy.html',
      alternates: [
        { lang: 'es', path: '/privacidad.html' },
        { lang: 'en', path: '/en/privacy.html' },
        { lang: 'x-default', path: '/privacidad.html' }
      ],
      schemaGraph: [
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/en/privacy.html#page`,
          url: `${SITE_URL}/en/privacy.html`,
          name: 'Privacy Policy — TuneIn Cinema & Jazz',
          inLanguage: 'en'
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/en/` },
            { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: `${SITE_URL}/en/privacy.html` }
          ]
        }
      ],
      mainHtml: `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/en/">Home</a> <span aria-hidden="true">/</span> <span>Privacy Policy</span>
    </nav>
    <article class="legal-card">
      <h1 class="hero-title" style="margin-bottom: 0.25rem;"><span>Privacy</span> Policy</h1>
      <p><strong>Last updated:</strong> ${TODAY}. <strong>TuneIn Cinema &amp; Jazz</strong> is built with privacy first: no accounts, no sign-ups, and no invasive advertising trackers.</p>

      <h2>1. Local Browser Storage (No Ad Tracking Cookies)</h2>
      <p>We strictly use your browser's <code>localStorage</code> and <code>sessionStorage</code> to store functional preferences locally on your device:</p>
      <ul>
        <li>Favorite radio stations and player volume setting.</li>
        <li>Preferred interface language (ES / EN) and local identified track history.</li>
        <li>Sleep Timer countdown state and accumulated listening time.</li>
      </ul>

      <h2>2. Microphone Usage in the Acoustic Identifier</h2>
      <p>Microphone access is <strong>never triggered automatically in the background</strong>. Permission is requested solely when you manually click the Acoustic Identifier button and direct digital stream sampling is unavailable. The 5-second audio snippet is processed transiently to match the track and is <strong>never saved or linked to any personal identity</strong>.</p>

      <h2>3. Third-Party Services &amp; Analytics</h2>
      <ul>
        <li><strong>Radio Streams:</strong> Audio streams connect directly to each broadcaster's public streaming endpoint.</li>
        <li><strong>Vercel Web Analytics:</strong> Cookie-less, aggregated performance and traffic metrics used solely to improve stability.</li>
        <li><strong>Voluntary Donations (PayPal):</strong> Optional donations are handled exclusively on PayPal's secure platform under PayPal's privacy policy.</li>
      </ul>

      <h2>4. Privacy Inquiries</h2>
      <p>For any privacy or broadcast-related questions, please email <a href="mailto:josevicente@gmail.com">josevicente@gmail.com</a> or visit our <a href="/en/contact.html">Contact page</a>.</p>
    </article>`
    })
  );

  // 3. Contacto ES
  writeBoth(
    'contacto.html',
    renderSubpageLayout({
      lang: 'es',
      title: 'Contacto y Sugerencias de Emisoras — TuneIn Cinema & Jazz',
      description: 'Contacta con TuneIn Cinema & Jazz para sugerir nuevas emisoras de bandas sonoras o jazz, reportar un stream caído o consultas sobre derechos.',
      canonicalPath: '/contacto.html',
      alternates: [
        { lang: 'es', path: '/contacto.html' },
        { lang: 'en', path: '/en/contact.html' },
        { lang: 'x-default', path: '/contacto.html' }
      ],
      schemaGraph: [
        {
          '@type': 'ContactPage',
          '@id': `${SITE_URL}/contacto.html#page`,
          url: `${SITE_URL}/contacto.html`,
          name: 'Contacto — TuneIn Cinema & Jazz',
          inLanguage: 'es'
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Contacto', item: `${SITE_URL}/contacto.html` }
          ]
        }
      ],
      mainHtml: `
    <nav class="seo-breadcrumb" aria-label="Ruta de navegación">
      <a href="/">Inicio</a> <span aria-hidden="true">/</span> <span>Contacto</span>
    </nav>
    <article class="legal-card">
      <h1 class="hero-title" style="margin-bottom: 0.25rem;"><span>Contacto</span> y Sugerencias</h1>
      <p>¿Conoces una emisora online de bandas sonoras o jazz que deberíamos incluir? ¿Has detectado un corte en alguna señal o eres titular de una radio y deseas actualizar tu ficha? Estaremos encantados de ayudarte.</p>

      <div class="contact-grid">
        <div class="contact-box">
          <h3>✉️ Correo electrónico directo</h3>
          <p>Escríbenos para sugerencias, soporte técnico o solicitudes de emisoras:</p>
          <p style="margin-top: 0.6rem;"><strong><a href="mailto:josevicente@gmail.com">josevicente@gmail.com</a></strong></p>
        </div>

        <div class="contact-box">
          <h3>💻 Repositorio del Proyecto</h3>
          <p>Proyecto abierto mantenido activamente con mejoras continuas de streaming y SEO:</p>
          <p style="margin-top: 0.6rem;"><strong><a href="https://github.com/josevicente-del/tunein-cinema-jazz" target="_blank" rel="noopener noreferrer">github.com/josevicente-del/tunein-cinema-jazz</a></strong></p>
        </div>
      </div>

      <h2>¿Qué información incluir al sugerir una emisora?</h2>
      <ul>
        <li>Nombre oficial de la emisora y página web.</li>
        <li>Género principal (Bandas Sonoras / Música de Cine o Jazz / Swing / Bebop).</li>
        <li>País/ciudad de emisión y, si la conoces, URL directa de streaming (MP3, AAC o HLS).</li>
      </ul>

      <p>Consulta también nuestra <a href="/privacidad.html">Política de Privacidad</a> o regresa al <a href="/">reproductor principal en directo</a>.</p>
    </article>`
    })
  );

  // 4. Contact EN
  writeBoth(
    'en/contact.html',
    renderSubpageLayout({
      lang: 'en',
      title: 'Contact & Station Submissions — TuneIn Cinema & Jazz',
      description: 'Contact TuneIn Cinema & Jazz to suggest new film soundtrack or jazz radio stations, report stream issues, or request broadcaster updates.',
      canonicalPath: '/en/contact.html',
      alternates: [
        { lang: 'es', path: '/contacto.html' },
        { lang: 'en', path: '/en/contact.html' },
        { lang: 'x-default', path: '/contacto.html' }
      ],
      schemaGraph: [
        {
          '@type': 'ContactPage',
          '@id': `${SITE_URL}/en/contact.html#page`,
          url: `${SITE_URL}/en/contact.html`,
          name: 'Contact — TuneIn Cinema & Jazz',
          inLanguage: 'en'
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/en/` },
            { '@type': 'ListItem', position: 2, name: 'Contact', item: `${SITE_URL}/en/contact.html` }
          ]
        }
      ],
      mainHtml: `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/en/">Home</a> <span aria-hidden="true">/</span> <span>Contact</span>
    </nav>
    <article class="legal-card">
      <h1 class="hero-title" style="margin-bottom: 0.25rem;"><span>Contact</span> &amp; Station Submissions</h1>
      <p>Know a great film score or jazz radio station we should feature? Spotted an offline stream, or represent a broadcaster wanting to update your listing? Reach out anytime.</p>

      <div class="contact-grid">
        <div class="contact-box">
          <h3>✉️ Direct Email</h3>
          <p>Contact us for station submissions, stream reports, or copyright inquiries:</p>
          <p style="margin-top: 0.6rem;"><strong><a href="mailto:josevicente@gmail.com">josevicente@gmail.com</a></strong></p>
        </div>

        <div class="contact-box">
          <h3>💻 Project Repository</h3>
          <p>Actively maintained web radio PWA with open-source technical improvements:</p>
          <p style="margin-top: 0.6rem;"><strong><a href="https://github.com/josevicente-del/tunein-cinema-jazz" target="_blank" rel="noopener noreferrer">github.com/josevicente-del/tunein-cinema-jazz</a></strong></p>
        </div>
      </div>

      <h2>How to Suggest a Radio Station</h2>
      <ul>
        <li>Official station name and homepage URL.</li>
        <li>Primary genre (Film Soundtracks / Movie Scores or Jazz / Swing / Bebop).</li>
        <li>City/country of origin and direct stream URL (MP3, AAC, or HLS) if available.</li>
      </ul>

      <p>Read our <a href="/en/privacy.html">Privacy Policy</a> or return to the <a href="/en/">live radio player</a>.</p>
    </article>`
    })
  );

  console.log('[SSG] Generadas 4 páginas de confianza: privacidad.html, en/privacy.html, contacto.html y en/contact.html.');
}

/**
 * Paso 4: Genera las 19 fichas individuales de emisora (/emisoras/<id>.html).
 */
function generateStationPages() {
  STATIONS.forEach((station) => {
    const isSoundtrack = station.group === 'soundtrack';
    const catPath = isSoundtrack ? '/bandas-sonoras.html' : '/jazz.html';
    const catName = isSoundtrack ? 'Bandas Sonoras & Cine' : 'Jazz, Bebop & Swing';
    const locationText = station.city && station.city !== 'Global' ? `${station.city} (${station.country})` : station.country;

    const pageTitle = `Escuchar ${station.name} (${station.dial}) en Directo — TuneIn Cinema & Jazz`;
    const metaDesc = fitMetaDescription(
      `Escucha ${station.name} en directo online gratis (${station.dial}, ${locationText}). ${station.genre}. ${station.description}`,
      156
    );
    const protocolLabel = station.protocol === 'hls' ? 'HLS Adaptativo (.m3u8) en alta definición' : 'Streaming directo MP3/AAC de baja latencia';
    const metadataInfo = station.hasLiveMetadata
      ? 'Esta emisora dispone de metadatos digitales en tiempo real conectados a nuestro proxy sin CORS, mostrando título, compositor y carátula oficial al instante.'
      : station.isAnalog
        ? 'Al ser una emisora de señal analógica/FM tradicional, incluye guía de programación EPG en horario de España y soporte para el identificador acústico tipo Shazam.'
        : 'Compatible con nuestro identificador acústico integrado tipo AHA Music y Shazam para descubrir al momento la canción y compositor que están sonando.';

    const relatedStations = STATIONS.filter((s) => s.group === station.group && s.id !== station.id).slice(0, 6);
    const inlineAudioHtml =
      station.protocol === 'mp3'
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
        <img src="/${escHtml(station.logo)}" alt="${escHtml(buildStationAlt(station, 'es'))}" class="station-detail-logo" width="320" height="180" />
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
            <img src="/${escHtml(rel.logo)}" alt="${escHtml(buildStationAlt(rel, 'es'))}" class="related-pill-logo" width="64" height="36" loading="lazy" />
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

    writeBoth(
      `emisoras/${station.id}.html`,
      renderSubpageLayout({
        lang: 'es',
        title: pageTitle,
        description: metaDesc,
        canonicalPath: `/emisoras/${station.id}.html`,
        schemaGraph,
        mainHtml
      })
    );
  });

  console.log(`[SSG] Generadas ${STATIONS.length} fichas individuales en /emisoras/*.html.`);
}

/**
 * Paso 5: Genera sitemap.xml con soporte xhtml:link hreflang y todas las URLs indexables.
 */
function generateSitemapXml() {
  const pairedEntries = [
    {
      loc: '/',
      priority: '1.0',
      changefreq: 'daily',
      includeImage: true,
      alternates: [
        { lang: 'es', path: '/' },
        { lang: 'en', path: '/en/' },
        { lang: 'x-default', path: '/' }
      ]
    },
    {
      loc: '/en/',
      priority: '1.0',
      changefreq: 'daily',
      includeImage: true,
      alternates: [
        { lang: 'es', path: '/' },
        { lang: 'en', path: '/en/' },
        { lang: 'x-default', path: '/' }
      ]
    },
    {
      loc: '/bandas-sonoras.html',
      priority: '0.9',
      changefreq: 'weekly',
      alternates: [
        { lang: 'es', path: '/bandas-sonoras.html' },
        { lang: 'en', path: '/en/soundtracks.html' },
        { lang: 'x-default', path: '/bandas-sonoras.html' }
      ]
    },
    {
      loc: '/en/soundtracks.html',
      priority: '0.9',
      changefreq: 'weekly',
      alternates: [
        { lang: 'es', path: '/bandas-sonoras.html' },
        { lang: 'en', path: '/en/soundtracks.html' },
        { lang: 'x-default', path: '/bandas-sonoras.html' }
      ]
    },
    {
      loc: '/jazz.html',
      priority: '0.9',
      changefreq: 'weekly',
      alternates: [
        { lang: 'es', path: '/jazz.html' },
        { lang: 'en', path: '/en/jazz.html' },
        { lang: 'x-default', path: '/jazz.html' }
      ]
    },
    {
      loc: '/en/jazz.html',
      priority: '0.9',
      changefreq: 'weekly',
      alternates: [
        { lang: 'es', path: '/jazz.html' },
        { lang: 'en', path: '/en/jazz.html' },
        { lang: 'x-default', path: '/jazz.html' }
      ]
    },
    {
      loc: '/privacidad.html',
      priority: '0.5',
      changefreq: 'monthly',
      alternates: [
        { lang: 'es', path: '/privacidad.html' },
        { lang: 'en', path: '/en/privacy.html' },
        { lang: 'x-default', path: '/privacidad.html' }
      ]
    },
    {
      loc: '/en/privacy.html',
      priority: '0.5',
      changefreq: 'monthly',
      alternates: [
        { lang: 'es', path: '/privacidad.html' },
        { lang: 'en', path: '/en/privacy.html' },
        { lang: 'x-default', path: '/privacidad.html' }
      ]
    },
    {
      loc: '/contacto.html',
      priority: '0.5',
      changefreq: 'monthly',
      alternates: [
        { lang: 'es', path: '/contacto.html' },
        { lang: 'en', path: '/en/contact.html' },
        { lang: 'x-default', path: '/contacto.html' }
      ]
    },
    {
      loc: '/en/contact.html',
      priority: '0.5',
      changefreq: 'monthly',
      alternates: [
        { lang: 'es', path: '/contacto.html' },
        { lang: 'en', path: '/en/contact.html' },
        { lang: 'x-default', path: '/contacto.html' }
      ]
    },
    ...STATIONS.map((s) => ({
      loc: `/emisoras/${s.id}.html`,
      priority: '0.8',
      changefreq: 'weekly',
      alternates: []
    }))
  ];

  const entriesXml = pairedEntries
    .map((u) => {
      const altXml = (u.alternates || [])
        .map((a) => `\n    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${SITE_URL}${a.path}" />`)
        .join('');
      const imgXml = u.includeImage
        ? `\n    <image:image>\n      <image:loc>${OG_IMAGE_URL}</image:loc>\n      <image:title>TuneIn Cinema &amp; Jazz — Live Film Soundtracks &amp; Jazz Radio</image:title>\n    </image:image>`
        : '';
      return `  <url>\n    <loc>${SITE_URL}${u.loc}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${altXml}${imgXml}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entriesXml}
</urlset>
`;

  writeBoth('sitemap.xml', xml);
  console.log(`[SSG] sitemap.xml actualizado con ${pairedEntries.length} URLs y etiquetas hreflang.`);
}

prerenderHomepages();
generateCategoryPages();
generateTrustPages();
generateStationPages();
generateSitemapXml();
