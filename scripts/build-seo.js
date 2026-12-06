/**
 * @file scripts/build-seo.js
 * @description Generador SSG (Static Site Generation) multilingüe (ES / EN) optimizado para SEO + GEO + Schema.org.
 * Genera automáticamente 62 páginas indexables sin contenido duplicado ni thin content:
 * 1. Portadas pre-renderizadas ES (index.html) y EN (en/index.html) con Organization + WebSite + hreflang.
 * 2. 4 páginas de categoría bilingües con tabla comparativa GEO (/bandas-sonoras.html <-> /en/soundtracks.html, /jazz.html <-> /en/jazz.html).
 * 3. 6 páginas de intención de uso (estudiar, trabajar, dormir) en ES y EN con tabla comparativa GEO.
 * 4. 8 hubs editoriales y de compositores/guías (John Williams & Hans Zimmer, Ennio Morricone, Miles Davis & John Coltrane, Cómo identificar canciones en la radio con Schema HowTo + Article + FAQPage).
 * 5. 4 páginas de confianza E-E-A-T: Privacidad y Contacto en ES y EN.
 * 6. 38 fichas individuales de emisora (19 ES + 19 EN) con guía estructurada H2/UL, fecha de actualización y hreflang recíprocos.
 * 7. sitemap.xml completo con 62 URLs y anotaciones xhtml:link hreflang.
 */

const fs = require('fs');
const path = require('path');
const { STATIONS, STATION_GROUPS } = require('../js/stations.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_URL = 'https://tunein-cinema-jazz.vercel.app';
const OG_IMAGE_URL = `${SITE_URL}/assets/og-image.png`;
const TODAY = new Date().toISOString().split('T')[0];

const ORGANIZATION_SCHEMA = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'TuneIn Cinema & Jazz',
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: OG_IMAGE_URL,
    width: 1200,
    height: 630
  },
  sameAs: ['https://github.com/josevicente-del/tunein-cinema-jazz'],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: 'josevicente@gmail.com',
    availableLanguage: ['Spanish', 'English']
  }
};

const EN_STATION_DESCRIPTIONS = {
  'movies-on-radio':
    'Leading 24/7 German film score station streaming Hollywood blockbusters, sci-fi epics, film noir classics, and unforgettable orchestral soundtracks non-stop.',
  'streaming-soundtracks':
    'Flagship 24seven.FM station dedicated exclusively to movie, TV, and video game scores by John Williams, Ennio Morricone, Hans Zimmer, and more, with 24/7 listener requests.',
  'cinemusic-radio-france':
    'Premier French cinema music station celebrating French and international film scores, symphonic suites, and legendary composers like Morricone, Delerue, and Williams.',
  cinemix:
    'Internationally acclaimed soundtrack station dedicated to original motion picture scores by John Williams, Ennio Morricone, Hans Zimmer, Jerry Goldsmith, and Howard Shore.',
  'soundtrack-radio-station':
    'Continuous 24/7 streaming of iconic movie, television, and video game soundtracks with live track metadata directly from Amsterdam.',
  'cinema-radio-spain':
    'Thematic Spanish film music station broadcasting 24/7 original scores, orchestral cinema suites, and timeless Hollywood classics in 192 kbps stereo from Madrid.',
  'la-musica-y-el-cine-rne':
    'Monographic program from Radio 5 (RNE) hosted by Daniel Gamboa, dedicated exclusively to the history of film music and its greatest composers.',
  'radio-clasica-cine':
    "Spain's national classical broadcaster (RTVE) featuring symphonic film suites, orchestral masterpieces, and dedicated cinema score programming in high-definition HLS.",
  'radio-3':
    "Spain's iconic cultural and music broadcaster (RNE), home to acclaimed cinema programs like El Séptimo Vicio, soundtrack specials, and late-night jazz sessions.",
  'radio-klara':
    'Historic independent radio from Valencia (since 1982). Dedicated Film Soundtrack blocks on Thu & Sun 22:00–24:00 and Tue 02:00–04:00 (CET), plus Jazz & Blues all week.',
  'radio-5':
    'Continuous news and culture channel from Radio Nacional de España featuring film reviews (De Película), box-office premieres, and cinema interviews.',
  'jazz-radio-bcn':
    'Independent live jazz radio broadcasting 24/7 from Barcelona with a curated mix of classic jazz, swing, bossa nova, vocalists, and emerging jazz talent.',
  'instrumental-jazz':
    'Pure vocal-free instrumental jazz featuring acoustic grand piano, upright bass, tenor saxophone, and brush drums—ideal for reading, studying, and deep focus.',
  'tsf-jazz':
    'Legendary Parisian jazz radio (89.9 FM) delivering pristine acoustic sound, swing legends, cool jazz, hard bop, and curated vocal jazz from Paris.',
  'jazzradio-1068-berlin':
    "Berlin's flagship jazz station (106.8 FM) streaming a cosmopolitan blend of swing, cool jazz, and soul jazz live from the German capital.",
  'smooth-jazz-lounge':
    'Velvety smooth jazz melodies, warm saxophone grooves, downtempo beats, and relaxing lounge atmospheres available 24/7 without pre-roll ads.',
  'acid-jazz':
    "High-energy blend of jazz, funk, soul, instrumental hip-hop, and rare groove inspired by the golden era of London's underground clubs.",
  'jazz-radio-classic':
    'Timeless anthology from Lyon celebrating jazz greats including Miles Davis, John Coltrane, Dave Brubeck, Duke Ellington, Thelonious Monk, and Billie Holiday.',
  'adroit-jazz':
    'High-fidelity contemporary, modal, and avant-garde jazz streaming ad-free from New York with rare live sessions and deep album cuts.'
};

const EN_STATION_GENRES = {
  'movies-on-radio': 'Film Music & Hollywood Scores',
  'streaming-soundtracks': 'Film, TV & Video Game Scores',
  'cinemusic-radio-france': 'Cinema Music & Orchestral OST',
  cinemix: 'Original Motion Picture Scores',
  'soundtrack-radio-station': 'Movie, TV & Game Soundtracks',
  'cinema-radio-spain': 'Film Scores & Cinema Music',
  'la-musica-y-el-cine-rne': 'Film Soundtrack Monographics',
  'radio-clasica-cine': 'Film Scores & Symphonic Classical',
  'radio-3': 'Cinema, Soundtracks & Jazz',
  'radio-klara': 'Film Soundtracks (Thu/Sun/Tue) & Jazz',
  'radio-5': 'Cinema, Culture & News',
  'jazz-radio-bcn': 'Classic, Contemporary & Vocal Jazz',
  'instrumental-jazz': 'Acoustic & Instrumental Jazz',
  'tsf-jazz': 'Traditional Jazz, Swing & Bebop',
  'jazzradio-1068-berlin': 'Cosmopolitan Cool Jazz & Swing',
  'smooth-jazz-lounge': 'Smooth Jazz & Chill Lounge',
  'acid-jazz': 'Acid Jazz, Funk & Rare Groove',
  'jazz-radio-classic': 'Classic Jazz & Historic Bebop',
  'adroit-jazz': 'Modern & Avant-Garde Jazz'
};

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Ajusta títulos para que nunca superen ~62 caracteres y eviten truncado en Google SERPs.
 */
function fitTitle(text, maxLen = 62) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 36 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–—]+$/, '');
}

/**
 * Ajusta meta descriptions garantizando <= 152 caracteres antes de escapar HTML (<= 158 escapado).
 */
function fitMetaDescription(text, maxLen = 150) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 105 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–.]+$/, '') + '.';
}

function getStationDesc(station, lang = 'es') {
  return lang === 'en' ? EN_STATION_DESCRIPTIONS[station.id] || station.description : station.description;
}

function getStationGenre(station, lang = 'es') {
  return lang === 'en' ? EN_STATION_GENRES[station.id] || station.genre : station.genre;
}

function getStationDetailHref(station, lang = 'es') {
  return lang === 'en' ? `/en/stations/${station.id}.html` : `/emisoras/${station.id}.html`;
}

function buildStationAlt(station, lang = 'es') {
  const location = station.city && station.city !== 'Global' ? station.city : (station.country || '');
  const prefix = lang === 'en' ? 'Logo of' : 'Logo de';
  return `${prefix} ${station.name}${location ? ' ' + location : ''}`.replace(/\s+/g, ' ').trim();
}

function renderStaticStationCard(station, isCompact = false, lang = 'es') {
  const is0NMovies = station.id === 'movies-on-radio';
  const altText = escHtml(buildStationAlt(station, lang));
  const detailHref = getStationDetailHref(station, lang);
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
          <p class="station-genre-tag">${escHtml(getStationGenre(station, lang))}</p>
          ${!isCompact ? `<p class="station-desc">${escHtml(getStationDesc(station, lang))}</p>` : ''}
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
 * Genera una tabla comparativa HTML optimizada para citabilidad en motores de búsqueda IA (GEO).
 */
function renderComparisonTableHtml(stations, lang, homeHref, headingText) {
  const isEn = lang === 'en';
  const rows = stations
    .map((s) => {
      const loc = s.city && s.city !== 'Global' ? `${s.city} (${s.country})` : s.country;
      const proto = s.protocol === 'hls' ? 'HLS HD' : 'MP3 Direct';
      const meta = s.hasLiveMetadata
        ? isEn
          ? 'Live API'
          : 'En vivo (API)'
        : isEn
          ? 'Shazam ID'
          : 'ID Acústico';
      return `
          <tr>
            <td><strong><a href="${getStationDetailHref(s, lang)}">${escHtml(s.name)}</a></strong></td>
            <td>${escHtml(loc)}</td>
            <td>${escHtml(getStationGenre(s, lang))}</td>
            <td>${proto}</td>
            <td>${meta}</td>
            <td><a href="${homeHref}#${escHtml(s.id)}">${isEn ? '▶ Listen' : '▶ Escuchar'}</a></td>
          </tr>`;
    })
    .join('');

  return `
    <section class="geo-comparison-section" aria-labelledby="comparison-heading">
      <h2 class="section-title" id="comparison-heading">${escHtml(headingText)}</h2>
      <div class="geo-comparison-wrap">
        <table class="geo-comparison-table">
          <thead>
            <tr>
              <th>${isEn ? 'Station' : 'Emisora'}</th>
              <th>${isEn ? 'Origin' : 'Origen'}</th>
              <th>${isEn ? 'Genre' : 'Género'}</th>
              <th>${isEn ? 'Stream' : 'Señal'}</th>
              <th>${isEn ? 'Track ID' : 'Metadatos'}</th>
              <th>${isEn ? 'Direct Link' : 'Acceso'}</th>
            </tr>
          </thead>
          <tbody>${rows}
          </tbody>
        </table>
      </div>
    </section>`;
}

/**
 * Paso 1: Pre-renderiza index.html (ES) y genera /en/index.html (EN) con Organization + WebSite + hreflang.
 */
function prerenderHomepages() {
  const indexPath = path.join(ROOT_DIR, 'index.html');
  let esHtml = fs.readFileSync(indexPath, 'utf8');

  const esFeatured = STATIONS.filter((s) => s.isFeatured)
    .map((s) => renderStaticStationCard(s, true, 'es'))
    .join('\n');
  const esCatalog = buildCatalogHtml('es');
  const esFooterStations = STATIONS.map(
    (s) => `<li><a href="/emisoras/${escHtml(s.id)}.html">${escHtml(s.name)}</a></li>`
  ).join('\n            ');

  esHtml = replaceMarkerBlock(esHtml, 'FEATURED', esFeatured);
  esHtml = replaceMarkerBlock(esHtml, 'CATALOG', esCatalog);
  esHtml = replaceMarkerBlock(esHtml, 'FOOTER_STATIONS', esFooterStations);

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
  const enFooterStations = STATIONS.map(
    (s) => `<li><a href="/en/stations/${escHtml(s.id)}.html">${escHtml(s.name)}</a></li>`
  ).join('\n            ');

  const enSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      ORGANIZATION_SCHEMA,
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/en/#website`,
        url: `${SITE_URL}/en/`,
        name: 'TuneIn Cinema & Jazz',
        inLanguage: 'en',
        publisher: { '@id': `${SITE_URL}/#organization` }
      },
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}/en/#webapp`,
        name: 'TuneIn Cinema & Jazz',
        url: `${SITE_URL}/en/`,
        inLanguage: 'en',
        description:
          'Free ad-free live online radio PWA for film soundtracks, movie scores, and classic jazz with built-in Shazam song identifier and sleep timer.',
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
          url: `${SITE_URL}/en/stations/${s.id}.html`
        }))
      }
    ]
  };

  let enHtml = esHtml
    .replace('<html lang="es">', '<html lang="en">')
    .replace(
      /<title>[\s\S]*?<\/title>/,
      '<title>TuneIn Cinema & Jazz — Live Film Scores & Jazz Radio</title>'
    )
    .replace(
      /<meta name="description" content="[^"]+">/,
      '<meta name="description" content="Listen free to live film soundtracks, movie scores, and classic jazz online radio with zero pre-roll ads. Built-in Shazam song ID and sleep timer.">'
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
      '<meta property="og:title" content="TuneIn Cinema & Jazz — Live Film Scores & Jazz Radio">'
    )
    .replace(
      /<meta property="og:description" content="[^"]+">/,
      '<meta property="og:description" content="Ad-free live online radio stations dedicated to Film Soundtracks (OST) and Jazz, with a built-in free Shazam song identifier.">'
    )
    .replace('<meta property="og:locale" content="es_ES">', '<meta property="og:locale" content="en_US">')
    .replace('<meta property="og:locale:alternate" content="en_US">', '<meta property="og:locale:alternate" content="es_ES">')
    .replace(
      /<meta name="twitter:title" content="[^"]+">/,
      '<meta name="twitter:title" content="TuneIn Cinema & Jazz — Live Film Scores & Jazz Radio">'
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
    .replace('Colección Exclusiva de Emisoras', 'Exclusive Curated Radio Collection')
    .replace('Emisoras Destacadas', 'Featured Stations')
    .replace('Dial Completo de Transmisión', 'Full Broadcast Dial')
    .replace('Preguntas Frecuentes', 'Frequently Asked Questions')
    .replace(
      'Guía rápida sobre nuestras emisoras de cine, jazz e identificador',
      'Quick guide to our film score, jazz stations, and acoustic identifier'
    )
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
    .replace('Directorio por Género', 'Browse by Genre')
    .replace('🎬 Emisoras de Bandas Sonoras &amp; Cine', '🎬 Film Soundtracks &amp; Cinema Radio')
    .replace('🎷 Emisoras de Jazz, Bebop &amp; Swing', '🎷 Jazz, Bebop &amp; Swing Radio')
    .replace('Modos de Escucha', 'Listening Moods')
    .replace('📚 Música de Cine para Estudiar', '📚 Film Scores for Studying')
    .replace('💼 Jazz Instrumental para Trabajar', '💼 Instrumental Jazz for Work')
    .replace('🌙 Radio Relajante para Dormir', '🌙 Relaxing Radio for Sleep')
    .replace('Compositores y Guías', 'Composers &amp; Guides')
    .replace('🎻 Radio John Williams &amp; Hans Zimmer', '🎻 John Williams &amp; Hans Zimmer Radio')
    .replace('🎞️ Radio Ennio Morricone &amp; Cine', '🎞️ Ennio Morricone &amp; Cinema Radio')
    .replace('🎺 Radio Miles Davis &amp; John Coltrane', '🎺 Miles Davis &amp; John Coltrane Radio')
    .replace('🎙️ Cómo Identificar Canciones de Radio', '🎙️ How to Identify Radio Songs')
    .replace('⏱️ Radio Pomodoro (25/5 sin Anuncios)', '⏱️ Pomodoro Radio Timer (Ad-Free)')
    .replace('⚡ Alternativa a TuneIn sin Anuncios', '⚡ Ad-Free TuneIn Alternative')
    .replace('🧩 Widget Embebible Gratis (&lt;iframe&gt;)', '🧩 Free Embeddable Radio Widget')
    .replace('Información y Confianza', 'Information &amp; Trust')
    .replace('🔒 Política de Privacidad', '🔒 Privacy Policy')
    .replace('✉️ Contacto y Sugerencias', '✉️ Contact &amp; Feedback')
    .replace('Fichas de Emisoras en Directo', 'Live Station Directory')
    .replace('href="/bandas-sonoras.html"', 'href="/en/soundtracks.html"')
    .replace('href="/jazz.html"', 'href="/en/jazz.html"')
    .replace('href="/musica-para-estudiar.html"', 'href="/en/study-music-radio.html"')
    .replace('href="/jazz-para-trabajar.html"', 'href="/en/jazz-for-work.html"')
    .replace('href="/radio-para-dormir.html"', 'href="/en/sleep-radio.html"')
    .replace('href="/radio-john-williams-hans-zimmer.html"', 'href="/en/john-williams-hans-zimmer-radio.html"')
    .replace('href="/radio-ennio-morricone.html"', 'href="/en/ennio-morricone-radio.html"')
    .replace('href="/radio-miles-davis-john-coltrane.html"', 'href="/en/miles-davis-john-coltrane-radio.html"')
    .replace('href="/como-identificar-canciones-radio.html"', 'href="/en/how-to-identify-radio-songs.html"')
    .replace('href="/pomodoro-radio.html"', 'href="/en/pomodoro-radio.html"')
    .replace('href="/alternativa-tunein-sin-anuncios.html"', 'href="/en/ad-free-tunein-alternative.html"')
    .replace('href="/widget.html"', 'href="/en/widget.html"')
    .replace('href="/privacidad.html"', 'href="/en/privacy.html"')
    .replace('href="/contacto.html"', 'href="/en/contact.html"')
    .replace('data-i18n="np.shareBtn">Compartir<', 'data-i18n="np.shareBtn">Share<');

  enHtml = replaceMarkerBlock(enHtml, 'FEATURED', enFeatured);
  enHtml = replaceMarkerBlock(enHtml, 'CATALOG', enCatalog);
  enHtml = replaceMarkerBlock(enHtml, 'FOOTER_STATIONS', enFooterStations);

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
 * Plantilla HTML compartida para subpáginas con Organization + freshness dateModified.
 */
function renderSubpageLayout({ lang = 'es', title, description, canonicalPath, alternates = [], schemaGraph, mainHtml, extraScripts = [] }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const safeTitle = fitTitle(title, 62);
  const safeDesc = fitMetaDescription(description, 150);
  const isEn = lang === 'en';
  const homeUrl = isEn ? '/en/' : '/';
  const soundtracksUrl = isEn ? '/en/soundtracks.html' : '/bandas-sonoras.html';
  const jazzUrl = isEn ? '/en/jazz.html' : '/jazz.html';
  const pomodoroUrl = isEn ? '/en/pomodoro-radio.html' : '/pomodoro-radio.html';
  const privacyUrl = isEn ? '/en/privacy.html' : '/privacidad.html';
  const contactUrl = isEn ? '/en/contact.html' : '/contacto.html';

  const altEs = alternates.find((a) => a.lang === 'es');
  const altEn = alternates.find((a) => a.lang === 'en');
  const hreflangTags = alternates
    .map((a) => `  <link rel="alternate" hreflang="${a.lang}" href="${SITE_URL}${a.path}">`)
    .join('\n');
  const scriptsHtml = extraScripts.map((src) => `  <script defer src="${src}"></script>`).join('\n');

  const fullGraph = [ORGANIZATION_SCHEMA, ...schemaGraph];

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(safeTitle)}</title>
  <meta name="description" content="${escHtml(safeDesc)}">
  <meta name="author" content="TuneIn Cinema & Jazz">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${escHtml(canonicalUrl)}">
${hreflangTags}
  <link rel="alternate" type="application/rss+xml" title="TuneIn Cinema & Jazz RSS Feed" href="${SITE_URL}/feed.xml">

  <!-- Open Graph / Redes Sociales (PNG 1200x630) -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="TuneIn Cinema & Jazz">
  <meta property="og:url" content="${escHtml(canonicalUrl)}">
  <meta property="og:title" content="${escHtml(safeTitle)}">
  <meta property="og:description" content="${escHtml(safeDesc)}">
  <meta property="og:image" content="${OG_IMAGE_URL}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${isEn ? 'en_US' : 'es_ES'}">

  <!-- Twitter / X Cards -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escHtml(safeTitle)}">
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
${JSON.stringify({ '@context': 'https://schema.org', '@graph': fullGraph }, null, 2)}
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
        <a href="${pomodoroUrl}" class="subpage-nav-link">${isEn ? '⏱️ Pomodoro' : '⏱️ Pomodoro'}</a>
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
${scriptsHtml ? scriptsHtml + '\n' : ''}</body>
</html>
`;
}

function renderCollectionCardsHtml(stations, lang, homeHref) {
  const isEn = lang === 'en';
  return stations
    .map(
      (s) => `
      <article class="station-card">
        <div class="station-card-media">
          <img src="/${escHtml(s.logo)}" alt="${escHtml(buildStationAlt(s, lang))}" class="station-logo" width="320" height="180" loading="lazy" />
          ${s.isSpanish ? `<span class="spain-badge">${isEn ? 'Spain' : 'España'}</span>` : ''}
        </div>
        <div class="station-card-info">
          <h3 class="station-name">${escHtml(s.name)}</h3>
          <p class="station-dial">${escHtml(s.dial)} · ${escHtml(s.country)}</p>
          <p class="station-genre-tag">${escHtml(getStationGenre(s, lang))}</p>
          <p class="station-desc">${escHtml(getStationDesc(s, lang))}</p>
          <div class="subpage-card-actions">
            <a href="${homeHref}#${escHtml(s.id)}" class="subpage-play-cta">${isEn ? '▶ Listen live' : '▶ Escuchar en directo'}</a>
            <a href="${getStationDetailHref(s, lang)}" class="station-detail-link">${isEn ? 'Station info →' : 'Ver ficha →'}</a>
          </div>
        </div>
      </article>`
    )
    .join('\n');
}

/**
 * Paso 2: Genera páginas de categoría en español e inglés con tabla comparativa GEO.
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
      title: 'Radio de Bandas Sonoras Online Gratis — TuneIn Cinema',
      description: 'Escucha gratis emisoras online de bandas sonoras de cine, series y videojuegos 24/7 sin anuncios: 0N Movies, Cinemix, Radio Clásica y más.',
      h1: 'Radio Online de <span>Bandas Sonoras</span> y Música de Cine en Directo',
      tag: 'Categoría Especializada · Bandas Sonoras (BSO)',
      intro1: 'Explora nuestra selección curada de 11 emisoras de radio online dedicadas a las bandas sonoras originales (BSO), suites sinfónicas de Hollywood, cine europeo, series y videojuegos. Todas las señales están verificadas para reproducción directa sin registro ni anuncios previos.',
      intro2: 'Desde clásicos inmortales de John Williams, Ennio Morricone y Jerry Goldsmith hasta composiciones de Hans Zimmer, Howard Shore o Alexandre Desplat, además de espacios españoles en RNE y Radio Klara Valencia.',
      stations: soundtrackStations,
      homeHref: '/',
      homeCta: '🎧 Abrir Reproductor Principal',
      otherLink: { href: '/jazz.html', label: '🎷 Explorar Emisoras de Jazz, Bebop y Swing →' },
      tableHeading: 'Comparativa rápida de emisoras de Bandas Sonoras en directo'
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
      title: 'Film Soundtracks & Movie Score Radio — TuneIn Cinema',
      description: 'Stream free 24/7 movie, TV, and video game soundtrack radio stations with zero pre-roll ads: 0N Movies, StreamingSoundtracks, Cinemix, and more.',
      h1: 'Live <span>Film Soundtracks</span> &amp; Movie Score Online Radio',
      tag: 'Curated Category · Film Scores & OST',
      intro1: 'Discover 11 curated live online radio stations dedicated to original motion picture soundtracks (OST), orchestral cinema suites, TV scores, and video game music. Every station streams directly without sign-ups or pre-roll ads.',
      intro2: 'Listen to iconic film composers including John Williams, Ennio Morricone, Hans Zimmer, Jerry Goldsmith, Howard Shore, and Alexandre Desplat 24/7 with live metadata and a built-in Shazam song identifier.',
      stations: soundtrackStations,
      homeHref: '/en/',
      homeCta: '🎧 Open Full Live Player',
      otherLink: { href: '/en/jazz.html', label: '🎷 Explore Live Jazz, Bebop & Swing Stations →' },
      tableHeading: 'Quick Comparison of Live Film Soundtrack Radio Stations'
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
      title: 'Radio de Jazz, Bebop y Swing Gratis — TuneIn Cinema',
      description: 'Sintoniza gratis emisoras de jazz en directo sin publicidad: Jazz Radio BCN, TSF Jazz París, JazzRadio Berlin, Smooth Jazz Lounge y Bebop.',
      h1: 'Radio Online de <span>Jazz</span>, Bebop, Swing y Lounge en Directo',
      tag: 'Categoría Especializada · Jazz Internacional & Español',
      intro1: 'Sintoniza gratis y en directo una colección de emisoras especializadas en jazz acústico, swing, bebop histórico, smooth jazz y rare groove transmitiendo 24 horas desde Barcelona, París, Berlín, Lyon, Londres, Nueva York y Valencia.',
      intro2: 'Disfruta de grandes maestros como Miles Davis, John Coltrane, Billie Holiday, Duke Ellington y Dave Brubeck junto a sesiones vocales e instrumentales, con temporizador de apagado e identificador acústico integrado.',
      stations: jazzStations,
      homeHref: '/',
      homeCta: '🎧 Abrir Reproductor Principal',
      otherLink: { href: '/bandas-sonoras.html', label: '🎬 Explorar Emisoras de Bandas Sonoras y Cine →' },
      tableHeading: 'Comparativa rápida de emisoras de Jazz en directo'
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
      title: 'Live Jazz, Bebop & Smooth Lounge Radio — TuneIn Jazz',
      description: 'Listen free to curated live jazz radio stations ad-free: Jazz Radio BCN, TSF Jazz Paris, JazzRadio 106.8 Berlin, Smooth Jazz Lounge, and Bebop.',
      h1: 'Live <span>Jazz</span>, Bebop, Swing &amp; Lounge Online Radio',
      tag: 'Curated Category · International & Spanish Jazz',
      intro1: 'Tune in free to handpicked live jazz radio stations streaming 24/7 acoustic jazz, swing, classic bebop, smooth lounge, and rare groove from Barcelona, Paris, Berlin, Lyon, London, New York, and Valencia.',
      intro2: 'Celebrate jazz legends like Miles Davis, John Coltrane, Billie Holiday, Duke Ellington, and Dave Brubeck alongside contemporary vocal and instrumental sessions, backed by our Sleep Timer and acoustic song identifier.',
      stations: jazzStations,
      homeHref: '/en/',
      homeCta: '🎧 Open Full Live Player',
      otherLink: { href: '/en/soundtracks.html', label: '🎬 Explore Live Film Soundtrack Stations →' },
      tableHeading: 'Quick Comparison of Live Jazz Radio Stations'
    }
  ];

  pages.forEach((cat) => {
    const isEn = cat.lang === 'en';
    const cardsHtml = renderCollectionCardsHtml(cat.stations, cat.lang, cat.homeHref);
    const tableHtml = renderComparisonTableHtml(cat.stations, cat.lang, cat.homeHref, cat.tableHeading);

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
      <p class="geo-freshness-meta">${isEn ? 'Verified streams · Updated' : 'Señales verificadas · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

${tableHtml}

    <section class="catalog-section" aria-labelledby="cat-stations-heading">
      <h2 class="section-title" id="cat-stations-heading">${isEn ? 'All Stations in This Category' : 'Todas las Emisoras de Esta Categoría'}</h2>
      <div class="group-grid" style="margin-top: 1rem;">
${cardsHtml}
      </div>
    </section>`;

    const schemaGraph = [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}${cat.canonicalPath}#page`,
        url: `${SITE_URL}${cat.canonicalPath}`,
        name: fitTitle(cat.title, 62),
        description: fitMetaDescription(cat.description, 150),
        inLanguage: cat.lang,
        dateModified: TODAY,
        publisher: { '@id': `${SITE_URL}/#organization` }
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

  console.log('[SSG] Generadas 4 páginas de categoría bilingües con tablas comparativas GEO.');
}

/**
 * Paso 3: Genera 6 páginas de intención de uso (Estudiar, Trabajar, Dormir) en ES y EN con tabla GEO.
 */
function generateUseCasePages() {
  const byIds = (ids) => ids.map((id) => STATIONS.find((s) => s.id === id)).filter(Boolean);

  const studyStations = byIds(['movies-on-radio', 'streaming-soundtracks', 'cinemix', 'soundtrack-radio-station', 'radio-clasica-cine', 'instrumental-jazz']);
  const workStations = byIds(['instrumental-jazz', 'jazz-radio-bcn', 'tsf-jazz', 'smooth-jazz-lounge', 'jazzradio-1068-berlin', 'jazz-radio-classic']);
  const sleepStations = byIds(['radio-clasica-cine', 'smooth-jazz-lounge', 'instrumental-jazz', 'cinemix', 'cinemusic-radio-france', 'la-musica-y-el-cine-rne']);

  const useCases = [
    {
      lang: 'es',
      relPath: 'musica-para-estudiar.html',
      canonicalPath: '/musica-para-estudiar.html',
      alternates: [
        { lang: 'es', path: '/musica-para-estudiar.html' },
        { lang: 'en', path: '/en/study-music-radio.html' },
        { lang: 'x-default', path: '/musica-para-estudiar.html' }
      ],
      title: 'Radio de Bandas Sonoras para Estudiar sin Anuncios',
      description: 'Escucha música instrumental de bandas sonoras y jazz acústico 24/7 para estudiar, leer u opositar sin letras ni anuncios que rompan el foco.',
      tag: 'Modo Concentración · Estudiar & Leer',
      h1: 'Música de <span>Bandas Sonoras</span> para Estudiar sin Anuncios',
      intro1: 'Las partituras cinematográficas y el jazz instrumental crean atmósfera sin competir con tu comprensión lectora. Aquí reunimos 6 emisoras estables para estudiar, opositar o leer sin anuncios previos.',
      intro2: 'Consejo Pomodoro: abre cualquier emisora en el reproductor y activa el Temporizador de Apagado (30 o 60 min) para marcar tus bloques de concentración automáticamente.',
      stations: studyStations,
      homeHref: '/',
      primaryStationId: 'movies-on-radio',
      otherLinks: [
        { href: '/jazz-para-trabajar.html', label: '💼 Jazz Instrumental para Trabajar →' },
        { href: '/radio-para-dormir.html', label: '🌙 Radio Relajante para Dormir →' }
      ]
    },
    {
      lang: 'en',
      relPath: 'en/study-music-radio.html',
      canonicalPath: '/en/study-music-radio.html',
      alternates: [
        { lang: 'es', path: '/musica-para-estudiar.html' },
        { lang: 'en', path: '/en/study-music-radio.html' },
        { lang: 'x-default', path: '/musica-para-estudiar.html' }
      ],
      title: 'Ad-Free Film Score & Jazz Radio for Studying',
      description: 'Stream free 24/7 movie scores and vocal-free instrumental jazz radio for studying, reading, and exam prep with zero pre-roll ads or lyrics.',
      tag: 'Focus Mode · Study & Reading',
      h1: '<span>Film Soundtracks</span> &amp; Instrumental Radio for Studying',
      intro1: 'Orchestral film scores and vocal-free acoustic jazz elevate focus without competing against reading comprehension. We handpicked our 6 cleanest 24/7 stations for studying and writing with zero pre-roll commercials.',
      intro2: 'Pomodoro tip: launch any station in the live player and set the built-in Sleep Timer (30 or 60 minutes) to frame focused study blocks effortlessly.',
      stations: studyStations,
      homeHref: '/en/',
      primaryStationId: 'movies-on-radio',
      otherLinks: [
        { href: '/en/jazz-for-work.html', label: '💼 Instrumental Jazz Radio for Work →' },
        { href: '/en/sleep-radio.html', label: '🌙 Calm Radio for Sleep & Relax →' }
      ]
    },
    {
      lang: 'es',
      relPath: 'jazz-para-trabajar.html',
      canonicalPath: '/jazz-para-trabajar.html',
      alternates: [
        { lang: 'es', path: '/jazz-para-trabajar.html' },
        { lang: 'en', path: '/en/jazz-for-work.html' },
        { lang: 'x-default', path: '/jazz-para-trabajar.html' }
      ],
      title: 'Radio de Jazz Instrumental para Trabajar Gratis',
      description: 'Ambienta tu jornada laboral o teletrabajo con emisoras de jazz acústico, smooth jazz y swing sin anuncios: Instrumental Jazz, TSF Jazz y más.',
      tag: 'Modo Productividad · Teletrabajo & Oficina',
      h1: 'Radio de <span>Jazz</span> para Trabajar y Mantener el Flujo Creativo',
      intro1: 'El jazz acústico, el piano de cola y el smooth jazz aportan un ritmo constante ideal para programar, diseñar, redactar o trabajar desde casa sin listas repetitivas.',
      intro2: 'Todas estas emisoras transmiten 24 horas en directo e incluyen identificador de canciones para guardar cualquier hallazgo en Spotify o YouTube.',
      stations: workStations,
      homeHref: '/',
      primaryStationId: 'instrumental-jazz',
      otherLinks: [
        { href: '/musica-para-estudiar.html', label: '📚 Bandas Sonoras para Estudiar →' },
        { href: '/radio-para-dormir.html', label: '🌙 Radio Relajante para Dormir →' }
      ]
    },
    {
      lang: 'en',
      relPath: 'en/jazz-for-work.html',
      canonicalPath: '/en/jazz-for-work.html',
      alternates: [
        { lang: 'es', path: '/jazz-para-trabajar.html' },
        { lang: 'en', path: '/en/jazz-for-work.html' },
        { lang: 'x-default', path: '/jazz-para-trabajar.html' }
      ],
      title: 'Live Instrumental & Smooth Jazz Radio for Work',
      description: 'Power your workday or remote office with ad-free acoustic jazz, smooth lounge, and Parisian swing stations: Instrumental Jazz, TSF Jazz & more.',
      tag: 'Productivity Mode · Work & Deep Flow',
      h1: 'Live <span>Jazz Radio</span> for Work, Coding &amp; Creative Flow',
      intro1: 'Acoustic piano jazz, warm upright bass, and curated smooth lounge create an effortless rhythm for coding, writing, designing, or remote work without repetitive algorithmic playlists.',
      intro2: 'Every station streams 24/7 with zero pre-roll ads and includes our instant song identifier whenever a track catches your ear.',
      stations: workStations,
      homeHref: '/en/',
      primaryStationId: 'instrumental-jazz',
      otherLinks: [
        { href: '/en/study-music-radio.html', label: '📚 Film Scores for Studying →' },
        { href: '/en/sleep-radio.html', label: '🌙 Calm Radio for Sleep →' }
      ]
    },
    {
      lang: 'es',
      relPath: 'radio-para-dormir.html',
      canonicalPath: '/radio-para-dormir.html',
      alternates: [
        { lang: 'es', path: '/radio-para-dormir.html' },
        { lang: 'en', path: '/en/sleep-radio.html' },
        { lang: 'x-default', path: '/radio-para-dormir.html' }
      ],
      title: 'Radio Online para Dormir con Temporizador — TuneIn',
      description: 'Escucha música clásica, bandas sonoras suaves y smooth jazz para dormir gratis con temporizador de apagado automático (15-60 min) y sin anuncios.',
      tag: 'Modo Noche · Descanso & Sleep Timer',
      h1: 'Radio Online Relajante para <span>Dormir</span> con Temporizador',
      intro1: 'Desconecta al final del día con suites sinfónicas suaves, jazz instrumental lento y smooth jazz lounge. Sin sobresaltos de cuñas publicitarias y con temporizador independiente.',
      intro2: 'Elige cualquiera de estas 6 emisoras nocturnas, selecciona 15, 30, 45 o 60 minutos en el botón Temporizador (🌙) y deja que el reproductor se apague solo.',
      stations: sleepStations,
      homeHref: '/',
      primaryStationId: 'smooth-jazz-lounge',
      otherLinks: [
        { href: '/musica-para-estudiar.html', label: '📚 Bandas Sonoras para Estudiar →' },
        { href: '/jazz-para-trabajar.html', label: '💼 Jazz Instrumental para Trabajar →' }
      ]
    },
    {
      lang: 'en',
      relPath: 'en/sleep-radio.html',
      canonicalPath: '/en/sleep-radio.html',
      alternates: [
        { lang: 'es', path: '/radio-para-dormir.html' },
        { lang: 'en', path: '/en/sleep-radio.html' },
        { lang: 'x-default', path: '/radio-para-dormir.html' }
      ],
      title: 'Calm Online Radio for Sleep with Sleep Timer',
      description: 'Unwind with soothing symphonic soundtracks, classical music, and smooth jazz radio featuring a built-in Sleep Timer (15–60 min) and no ads.',
      tag: 'Night Mode · Relax & Sleep Timer',
      h1: 'Relaxing Online Radio for <span>Sleep</span> with Sleep Timer',
      intro1: 'Wind down gently with calm orchestral film suites, soft acoustic piano jazz, and velvety smooth lounge—free from loud commercials and paired with an independent Sleep Timer.',
      intro2: 'Pick any of these 6 calming stations, tap the Sleep Timer (🌙) in the header for 15, 30, 45, or 60 minutes, and let the player stop automatically once you fall asleep.',
      stations: sleepStations,
      homeHref: '/en/',
      primaryStationId: 'smooth-jazz-lounge',
      otherLinks: [
        { href: '/en/study-music-radio.html', label: '📚 Film Scores for Studying →' },
        { href: '/en/jazz-for-work.html', label: '💼 Instrumental Jazz for Work →' }
      ]
    }
  ];

  useCases.forEach((uc) => {
    const isEn = uc.lang === 'en';
    const cardsHtml = renderCollectionCardsHtml(uc.stations, uc.lang, uc.homeHref);
    const tableHtml = renderComparisonTableHtml(
      uc.stations,
      uc.lang,
      uc.homeHref,
      isEn ? 'Station Comparison for This Mode' : 'Comparativa de emisoras recomendadas'
    );

    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${uc.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(uc.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(uc.tag)}</span>
      <h1 class="hero-title">${uc.h1}</h1>
      <p class="hero-desc">${escHtml(uc.intro1)}</p>
      <p class="hero-desc" style="margin-top: 0.75rem;">${escHtml(uc.intro2)}</p>
      <div class="subpage-hero-actions">
        <a href="${uc.homeHref}#${escHtml(uc.primaryStationId)}" class="subpage-play-cta">${isEn ? '▶ Start Listening Now' : '▶ Empezar a Escuchar Ahora'}</a>
        ${uc.otherLinks.map((l) => `<a href="${l.href}" class="subpage-secondary-cta">${l.label}</a>`).join('\n        ')}
      </div>
      <p class="geo-freshness-meta">${isEn ? 'Curated guide · Updated' : 'Guía curada · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

${tableHtml}

    <section class="catalog-section" aria-labelledby="uc-stations-heading">
      <h2 class="section-title" id="uc-stations-heading">${isEn ? 'Recommended Live Stations' : 'Emisoras Recomendadas en Directo'}</h2>
      <div class="group-grid" style="margin-top: 1rem;">
${cardsHtml}
      </div>
    </section>`;

    const schemaGraph = [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}${uc.canonicalPath}#page`,
        url: `${SITE_URL}${uc.canonicalPath}`,
        name: fitTitle(uc.title, 62),
        description: fitMetaDescription(uc.description, 150),
        inLanguage: uc.lang,
        dateModified: TODAY,
        publisher: { '@id': `${SITE_URL}/#organization` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${uc.homeHref}` },
          { '@type': 'ListItem', position: 2, name: uc.tag, item: `${SITE_URL}${uc.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      uc.relPath,
      renderSubpageLayout({
        lang: uc.lang,
        title: uc.title,
        description: uc.description,
        canonicalPath: uc.canonicalPath,
        alternates: uc.alternates,
        schemaGraph,
        mainHtml
      })
    );
  });

  console.log('[SSG] Generadas 6 páginas de intención de uso (estudiar, trabajar, dormir) con tablas GEO.');
}

/**
 * Paso 4: Genera 8 hubs editoriales de alto valor (Programmatic SEO + GEO):
 * - 6 páginas de Compositores y Leyendas del Jazz (ES <-> EN) con valor editorial único + tabla comparativa + FAQ.
 * - 2 guías HowTo "Cómo identificar canciones que suenan en la radio online" (ES <-> EN) con Schema HowTo + Article + FAQPage.
 */
function generateEditorialHubPages() {
  const byIds = (ids) => ids.map((id) => STATIONS.find((s) => s.id === id)).filter(Boolean);

  const composerHubs = [
    {
      lang: 'es',
      relPath: 'radio-john-williams-hans-zimmer.html',
      canonicalPath: '/radio-john-williams-hans-zimmer.html',
      alternates: [
        { lang: 'es', path: '/radio-john-williams-hans-zimmer.html' },
        { lang: 'en', path: '/en/john-williams-hans-zimmer-radio.html' },
        { lang: 'x-default', path: '/radio-john-williams-hans-zimmer.html' }
      ],
      title: 'Radio de John Williams y Hans Zimmer Online Gratis',
      description: 'Dónde escuchar gratis en directo bandas sonoras de John Williams (Star Wars, Jurassic Park) y Hans Zimmer (Interstellar, Gladiator) 24/7 sin anuncios.',
      tag: 'Compositores · Bandas Sonoras Épicas',
      h1: 'Dónde Escuchar <span>John Williams</span> y <span>Hans Zimmer</span> en la Radio Online',
      summary: 'Si buscas suites sinfónicas de Star Wars, Jurassic Park, Indiana Jones, Interstellar, Gladiator o Inception sin anuncios previos ni registro, estas 6 emisoras de bandas sonoras programan a John Williams y Hans Zimmer a diario en rotación continua 24/7.',
      bulletsHeading: 'Obras habituales en emisión y trucos para identificarlas',
      bullets: [
        '<strong>Clásicos de John Williams:</strong> Star Wars, Jurassic Park, Harry Potter, Schindler\'s List, E.T. e Indiana Jones en rotación frecuente en <em>0N Movies</em>, <em>Cinemix</em> y <em>StreamingSoundtracks</em>.',
        '<strong>Partituras de Hans Zimmer:</strong> Interstellar, Gladiator, Inception, Dune y Piratas del Caribe suenan a diario en <em>Soundtrack Radio Station</em> y <em>Cinema Radio Madrid</em>.',
        '<strong>Metadatos reales en pantalla:</strong> Las 5 emisoras digitales de esta selección muestran título y compositor al instante para que puedas abrir la suite completa en Spotify o YouTube.'
      ],
      stations: byIds(['movies-on-radio', 'streaming-soundtracks', 'cinemix', 'soundtrack-radio-station', 'cinema-radio-spain', 'radio-clasica-cine']),
      homeHref: '/',
      primaryStationId: 'movies-on-radio'
    },
    {
      lang: 'en',
      relPath: 'en/john-williams-hans-zimmer-radio.html',
      canonicalPath: '/en/john-williams-hans-zimmer-radio.html',
      alternates: [
        { lang: 'es', path: '/radio-john-williams-hans-zimmer.html' },
        { lang: 'en', path: '/en/john-williams-hans-zimmer-radio.html' },
        { lang: 'x-default', path: '/radio-john-williams-hans-zimmer.html' }
      ],
      title: 'John Williams & Hans Zimmer Live Radio Online Free',
      description: 'Stream free 24/7 movie score radio stations playing John Williams (Star Wars, Jurassic Park) and Hans Zimmer (Interstellar, Gladiator) ad-free.',
      tag: 'Composers · Epic Film Scores',
      h1: 'Live Radio for <span>John Williams</span> &amp; <span>Hans Zimmer</span> Scores',
      summary: 'Looking for non-stop symphonic suites from Star Wars, Jurassic Park, Interstellar, Gladiator, or Dune without commercials? These 6 verified film score stations feature John Williams and Hans Zimmer in daily 24/7 rotation.',
      bulletsHeading: 'Signature Works in Rotation & Track Discovery',
      bullets: [
        '<strong>John Williams staples:</strong> Star Wars, Jurassic Park, Schindler\'s List, Harry Potter, and Indiana Jones appear frequently on <em>0N Movies</em>, <em>Cinemix</em>, and <em>StreamingSoundtracks</em>.',
        '<strong>Hans Zimmer epics:</strong> Interstellar, Gladiator, Inception, Dune, and The Dark Knight rotate daily on <em>Soundtrack Radio Station</em> and <em>Cinema Radio</em>.',
        '<strong>Instant Now Playing info:</strong> Five of these stations expose live track and composer metadata via our CORS-free proxy, with 1-click links to Spotify and YouTube.'
      ],
      stations: byIds(['movies-on-radio', 'streaming-soundtracks', 'cinemix', 'soundtrack-radio-station', 'cinema-radio-spain', 'radio-clasica-cine']),
      homeHref: '/en/',
      primaryStationId: 'movies-on-radio'
    },
    {
      lang: 'es',
      relPath: 'radio-ennio-morricone.html',
      canonicalPath: '/radio-ennio-morricone.html',
      alternates: [
        { lang: 'es', path: '/radio-ennio-morricone.html' },
        { lang: 'en', path: '/en/ennio-morricone-radio.html' },
        { lang: 'x-default', path: '/radio-ennio-morricone.html' }
      ],
      title: 'Radio de Ennio Morricone y Cine Clásico Online Gratis',
      description: 'Escucha gratis emisoras online con bandas sonoras de Ennio Morricone (Cinema Paradiso, La Misión), Georges Delerue y cine europeo 24/7 sin anuncios.',
      tag: 'Compositores · Cine Clásico & Europeo',
      h1: 'Radio Online de <span>Ennio Morricone</span> y Grandes Clásicos del Cine',
      summary: 'Las melodías inmortales de Ennio Morricone (Cinema Paradiso, La Misión, El bueno, el feo y el malo, Érase una vez en América) junto a maestros europeos como Nino Rota, Georges Delerue o Vladimir Cosma tienen su hogar en estas 5 emisoras especializadas.',
      bulletsHeading: 'Por qué elegir estas emisoras para cine clásico y europeo',
      bullets: [
        '<strong>Especial cine europeo:</strong> <em>CINEMUSIC Radio Francia</em> destaca por combinar partituras francesas e italianas clásicas con joyas difíciles de encontrar en algoritmos comerciales.',
        '<strong>Monográficos en español:</strong> <em>La música y el cine (RNE)</em> y <em>Radio Clásica (RNE)</em> dedican programas completos a analizar la obra de Morricone y compositores clásicos.',
        '<strong>Rotación 24/7 con metadatos:</strong> <em>Cinemix</em> y <em>StreamingSoundtracks</em> muestran el título exacto y la película mientras suena la obra.'
      ],
      stations: byIds(['cinemusic-radio-france', 'cinemix', 'streaming-soundtracks', 'la-musica-y-el-cine-rne', 'radio-clasica-cine']),
      homeHref: '/',
      primaryStationId: 'cinemusic-radio-france'
    },
    {
      lang: 'en',
      relPath: 'en/ennio-morricone-radio.html',
      canonicalPath: '/en/ennio-morricone-radio.html',
      alternates: [
        { lang: 'es', path: '/radio-ennio-morricone.html' },
        { lang: 'en', path: '/en/ennio-morricone-radio.html' },
        { lang: 'x-default', path: '/radio-ennio-morricone.html' }
      ],
      title: 'Ennio Morricone & Classic Cinema Radio Live Free',
      description: 'Listen free to 24/7 online radio streaming Ennio Morricone (Cinema Paradiso, The Mission), Nino Rota, and classic European film scores ad-free.',
      tag: 'Composers · Classic & European Cinema',
      h1: 'Live Online Radio for <span>Ennio Morricone</span> &amp; Classic Film Scores',
      summary: 'Experience timeless works by Ennio Morricone (Cinema Paradiso, The Mission, Once Upon a Time in the West) alongside Nino Rota, Georges Delerue, and Jerry Goldsmith on these 5 handpicked ad-free stations.',
      bulletsHeading: 'Where Classic & European Cinema Scores Shine',
      bullets: [
        '<strong>European film heritage:</strong> <em>CINEMUSIC Radio France</em> excels at pairing Italian and French cinema masterpieces with symphonic Hollywood classics.',
        '<strong>Deep catalog rotation:</strong> <em>Cinemix</em> and <em>StreamingSoundtracks</em> stream rare Morricone cues 24/7 with live film and composer tags.',
        '<strong>Symphonic broadcasts:</strong> Spain\'s <em>Radio Clásica (RNE)</em> and <em>La música y el cine</em> offer rich concert recordings and composer retrospectives.'
      ],
      stations: byIds(['cinemusic-radio-france', 'cinemix', 'streaming-soundtracks', 'la-musica-y-el-cine-rne', 'radio-clasica-cine']),
      homeHref: '/en/',
      primaryStationId: 'cinemusic-radio-france'
    },
    {
      lang: 'es',
      relPath: 'radio-miles-davis-john-coltrane.html',
      canonicalPath: '/radio-miles-davis-john-coltrane.html',
      alternates: [
        { lang: 'es', path: '/radio-miles-davis-john-coltrane.html' },
        { lang: 'en', path: '/en/miles-davis-john-coltrane-radio.html' },
        { lang: 'x-default', path: '/radio-miles-davis-john-coltrane.html' }
      ],
      title: 'Radio de Miles Davis y John Coltrane — Jazz Clásico',
      description: 'Escucha gratis en directo emisoras de jazz clásico, bebop y modal con Miles Davis, John Coltrane, Bill Evans, Billie Holiday y Dave Brubeck.',
      tag: 'Leyendas del Jazz · Bebop & Modal',
      h1: 'Radio Online de <span>Miles Davis</span>, <span>John Coltrane</span> y Jazz Clásico',
      summary: 'Si disfrutas del jazz modal, el hard bop y los discos esenciales de Blue Note o Prestige (Kind of Blue, A Love Supreme, Time Out), estas 5 emisoras europeas y neoyorquinas programan jazz acústico auténtico las 24 horas sin anuncios previos.',
      bulletsHeading: 'Qué emisora elegir según tu estilo de jazz',
      bullets: [
        '<strong>Antología histórica pura:</strong> <em>Jazz Radio Classic (Lyon)</em> está centrada en los grandes maestros: Miles Davis, John Coltrane, Thelonious Monk, Duke Ellington y Billie Holiday.',
        '<strong>Escena europea de referencia:</strong> <em>TSF Jazz (París)</em>, <em>Jazz Radio BCN (Barcelona)</em> y <em>JazzRadio 106.8 Berlin</em> combinan clásicos con directos y jazz contemporáneo.',
        '<strong>Jazz modal y vanguardia:</strong> <em>Adroit Jazz Underground (Nueva York)</em> ofrece cortes profundos y grabaciones de club sin publicidad.'
      ],
      stations: byIds(['jazz-radio-classic', 'tsf-jazz', 'jazz-radio-bcn', 'jazzradio-1068-berlin', 'adroit-jazz']),
      homeHref: '/',
      primaryStationId: 'jazz-radio-classic'
    },
    {
      lang: 'en',
      relPath: 'en/miles-davis-john-coltrane-radio.html',
      canonicalPath: '/en/miles-davis-john-coltrane-radio.html',
      alternates: [
        { lang: 'es', path: '/radio-miles-davis-john-coltrane.html' },
        { lang: 'en', path: '/en/miles-davis-john-coltrane-radio.html' },
        { lang: 'x-default', path: '/radio-miles-davis-john-coltrane.html' }
      ],
      title: 'Miles Davis & John Coltrane Live Jazz Radio Free',
      description: 'Stream free 24/7 classic, modal, and bebop jazz radio featuring Miles Davis, John Coltrane, Bill Evans, Billie Holiday, and Dave Brubeck ad-free.',
      tag: 'Jazz Legends · Bebop & Modal Jazz',
      h1: 'Live Radio for <span>Miles Davis</span>, <span>John Coltrane</span> &amp; Classic Jazz',
      summary: 'From Kind of Blue and A Love Supreme to classic Blue Note sessions, these 5 curated European and New York jazz broadcasters stream authentic acoustic jazz, hard bop, and swing 24/7 with zero pre-roll ads.',
      bulletsHeading: 'Choosing the Right Classic Jazz Station',
      bullets: [
        '<strong>Pure jazz anthology:</strong> <em>Jazz Radio Classic (Lyon)</em> focuses on legendary recordings from Miles Davis, John Coltrane, Dave Brubeck, Thelonious Monk, and Billie Holiday.',
        '<strong>Iconic European broadcasters:</strong> <em>TSF Jazz Paris</em>, <em>Jazz Radio BCN</em>, and <em>JazzRadio 106.8 Berlin</em> balance classic standards with curated live sessions.',
        '<strong>Deep cuts & modal jazz:</strong> <em>Adroit Jazz Underground (NYC)</em> streams ad-free modern, fusion, and avant-garde club sessions.'
      ],
      stations: byIds(['jazz-radio-classic', 'tsf-jazz', 'jazz-radio-bcn', 'jazzradio-1068-berlin', 'adroit-jazz']),
      homeHref: '/en/',
      primaryStationId: 'jazz-radio-classic'
    }
  ];

  composerHubs.forEach((hub) => {
    const isEn = hub.lang === 'en';
    const tableHtml = renderComparisonTableHtml(
      hub.stations,
      hub.lang,
      hub.homeHref,
      isEn ? 'Stations Playing These Composers & Legends' : 'Comparativa de emisoras recomendadas'
    );
    const cardsHtml = renderCollectionCardsHtml(hub.stations, hub.lang, hub.homeHref);

    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${hub.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(hub.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(hub.tag)}</span>
      <h1 class="hero-title">${hub.h1}</h1>
      <p class="hero-desc">${escHtml(hub.summary)}</p>
      <div class="subpage-hero-actions">
        <a href="${hub.homeHref}#${escHtml(hub.primaryStationId)}" class="subpage-play-cta">${isEn ? '▶ Listen Live Now' : '▶ Escuchar Ahora en Directo'}</a>
        <a href="${isEn ? '/en/how-to-identify-radio-songs.html' : '/como-identificar-canciones-radio.html'}" class="subpage-secondary-cta">${isEn ? '🎙️ How to Identify Playing Tracks →' : '🎙️ Cómo Identificar Canciones en la Radio →'}</a>
      </div>
      <p class="geo-freshness-meta">${isEn ? 'Editorial guide by TuneIn Cinema & Jazz · Updated' : 'Guía editorial de TuneIn Cinema & Jazz · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

    <article class="station-guide-card">
      <h2>${escHtml(hub.bulletsHeading)}</h2>
      <ul>
        ${hub.bullets.map((b) => `<li>${b}</li>`).join('\n        ')}
      </ul>
    </article>

${tableHtml}

    <section class="catalog-section" aria-labelledby="hub-stations-heading">
      <h2 class="section-title" id="hub-stations-heading">${isEn ? 'Direct Access to Featured Stations' : 'Acceso Directo a las Emisoras Seleccionadas'}</h2>
      <div class="group-grid" style="margin-top: 1rem;">
${cardsHtml}
      </div>
    </section>`;

    const schemaGraph = [
      {
        '@type': 'Article',
        '@id': `${SITE_URL}${hub.canonicalPath}#article`,
        headline: fitTitle(hub.title, 62),
        description: fitMetaDescription(hub.description, 150),
        datePublished: TODAY,
        dateModified: TODAY,
        inLanguage: hub.lang,
        author: { '@id': `${SITE_URL}/#organization` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        image: OG_IMAGE_URL,
        mainEntityOfPage: `${SITE_URL}${hub.canonicalPath}`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${hub.homeHref}` },
          { '@type': 'ListItem', position: 2, name: hub.tag, item: `${SITE_URL}${hub.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      hub.relPath,
      renderSubpageLayout({
        lang: hub.lang,
        title: hub.title,
        description: hub.description,
        canonicalPath: hub.canonicalPath,
        alternates: hub.alternates,
        schemaGraph,
        mainHtml
      })
    );
  });

  // Guía práctica HowTo bilingüe: Cómo identificar canciones que suenan en la radio online
  const howToGuides = [
    {
      lang: 'es',
      relPath: 'como-identificar-canciones-radio.html',
      canonicalPath: '/como-identificar-canciones-radio.html',
      alternates: [
        { lang: 'es', path: '/como-identificar-canciones-radio.html' },
        { lang: 'en', path: '/en/how-to-identify-radio-songs.html' },
        { lang: 'x-default', path: '/como-identificar-canciones-radio.html' }
      ],
      title: 'Cómo Identificar Canciones de la Radio Online Gratis',
      description: 'Guía paso a paso para saber qué canción suena en la radio online sin instalar apps: metadatos en directo, motor acústico tipo Shazam e historial.',
      tag: 'Guía Práctica · Identificador de Canciones',
      h1: 'Cómo <span>Identificar Canciones</span> que Suenan en la Radio Online',
      summary: 'Descubrir el nombre de una banda sonora o un tema de jazz que suena en la radio no requiere instalar aplicaciones externas. En TuneIn Cinema & Jazz combinamos lectura automática de metadatos sin bloqueos CORS con reconocimiento acústico tipo Shazam integrado directamente en el navegador.',
      steps: [
        {
          name: 'Sintoniza la emisora en el reproductor web',
          text: 'Abre cualquier emisora del catálogo (por ejemplo 0N Movies, Cinemix, TSF Jazz o Radio Clásica) directamente desde el navegador en móvil u ordenador.'
        },
        {
          name: 'Comprueba los metadatos automáticos en directo',
          text: 'Las emisoras digitales muestran automáticamente el título real, compositor y carátula oficial en el panel «Sonando Ahora» gracias a nuestro proxy serverless sin errores CORS.'
        },
        {
          name: 'Usa el Identificador Acústico en emisoras sin metadatos',
          text: 'Si escuchas una emisora analógica o sin metadatos (como Radio Klara o Radio Clásica), pulsa el botón «Escuchar e Identificar Ahora». El servidor muestrea el stream digital durante unos segundos y devuelve el tema detectado.'
        },
        {
          name: 'Guarda el tema o ábrelo en Spotify y YouTube',
          text: 'Cada canción reconocida se guarda automáticamente en tu historial local del navegador con accesos directos a Spotify, YouTube y botón de compartir.'
        }
      ],
      faqs: [
        {
          q: '¿Se activa el micrófono automáticamente al entrar en la web?',
          a: 'No. El micrófono nunca se activa en segundo plano; primero se intenta muestrear el stream digital desde el servidor y solo se solicita permiso manual si tú pulsas el botón y la emisora no permite muestreo directo.'
        },
        {
          q: '¿Funciona con bandas sonoras instrumentales sin letra?',
          a: 'Sí, el reconocimiento acústico analiza la huella espectral del audio (armonía, ritmo y orquestación), por lo que identifica tanto bandas sonoras instrumentales como solos de jazz.'
        }
      ],
      homeHref: '/'
    },
    {
      lang: 'en',
      relPath: 'en/how-to-identify-radio-songs.html',
      canonicalPath: '/en/how-to-identify-radio-songs.html',
      alternates: [
        { lang: 'es', path: '/como-identificar-canciones-radio.html' },
        { lang: 'en', path: '/en/how-to-identify-radio-songs.html' },
        { lang: 'x-default', path: '/como-identificar-canciones-radio.html' }
      ],
      title: 'How to Identify Songs Playing on Online Radio Free',
      description: 'Step-by-step guide to recognizing any movie score or jazz song playing on online radio without extra apps: live metadata proxy & acoustic Shazam ID.',
      tag: 'Practical Guide · Song Recognition',
      h1: 'How to <span>Identify Songs</span> Playing on Online Radio Free',
      summary: 'Finding the name of an orchestral film score or jazz track on live radio does not require installing separate apps. TuneIn Cinema & Jazz pairs a CORS-free live metadata proxy with a built-in Shazam-style acoustic song identifier right inside your browser.',
      steps: [
        {
          name: 'Tune in to any station in the web player',
          text: 'Open any of the 19 live stations (such as 0N Movies, Cinemix, TSF Jazz, or Jazz Radio BCN) directly on desktop or mobile with zero sign-up.'
        },
        {
          name: 'Check real-time Now Playing metadata',
          text: 'Digital stations automatically display verified song titles, composers, and cover art via our serverless metadata proxy without browser CORS errors.'
        },
        {
          name: 'Tap the built-in Acoustic Identifier for analog stations',
          text: 'When listening to an FM or metadata-free stream, press "Listen & Identify Now". Our backend samples a short audio fingerprint and returns the track match in seconds.'
        },
        {
          name: 'Open on Spotify/YouTube or share with one click',
          text: 'Identified tracks are saved locally in your browser history with 1-click links to Spotify, YouTube, and a Share button.'
        }
      ],
      faqs: [
        {
          q: 'Does the site ever access my microphone automatically?',
          a: 'Never. Microphone access is strictly opt-in and only requested if you manually click the acoustic identifier on a stream that does not allow direct server sampling.'
        },
        {
          q: 'Can it recognize instrumental film scores and acoustic jazz?',
          a: 'Yes. Acoustic fingerprinting analyzes spectral audio patterns rather than lyrics, making it effective for orchestral movie scores and instrumental jazz.'
        }
      ],
      homeHref: '/en/'
    }
  ];

  howToGuides.forEach((g) => {
    const isEn = g.lang === 'en';
    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${g.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(g.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(g.tag)}</span>
      <h1 class="hero-title">${g.h1}</h1>
      <p class="hero-desc">${escHtml(g.summary)}</p>
      <div class="subpage-hero-actions">
        <a href="${g.homeHref}" class="subpage-play-cta">${isEn ? '🎙️ Try the Built-In Song Identifier Now' : '🎙️ Probar el Identificador de Canciones Ahora'}</a>
      </div>
      <p class="geo-freshness-meta">${isEn ? 'Technical guide by TuneIn Cinema & Jazz · Updated' : 'Guía técnica de TuneIn Cinema & Jazz · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

    <article class="legal-card">
      <h2>${isEn ? 'Step-by-Step: Recognize Any Playing Track' : 'Paso a paso para reconocer cualquier canción en emisión'}</h2>
      <ol style="padding-left: 1.35rem; display: flex; flex-direction: column; gap: 0.85rem;">
        ${g.steps.map((st) => `<li><strong>${escHtml(st.name)}:</strong> ${escHtml(st.text)}</li>`).join('\n        ')}
      </ol>

      <h2>${isEn ? 'Frequently Asked Questions' : 'Preguntas Frecuentes'}</h2>
      <div class="faq-list">
        ${g.faqs
          .map(
            (f) => `
        <details class="faq-item" open>
          <summary class="faq-question">${escHtml(f.q)}</summary>
          <p class="faq-answer">${escHtml(f.a)}</p>
        </details>`
          )
          .join('\n')}
      </div>
    </article>`;

    const schemaGraph = [
      {
        '@type': 'Article',
        '@id': `${SITE_URL}${g.canonicalPath}#article`,
        headline: fitTitle(g.title, 62),
        description: fitMetaDescription(g.description, 150),
        datePublished: TODAY,
        dateModified: TODAY,
        inLanguage: g.lang,
        author: { '@id': `${SITE_URL}/#organization` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        image: OG_IMAGE_URL
      },
      {
        '@type': 'HowTo',
        '@id': `${SITE_URL}${g.canonicalPath}#howto`,
        name: fitTitle(g.title, 62),
        description: fitMetaDescription(g.description, 150),
        inLanguage: g.lang,
        step: g.steps.map((st, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          name: st.name,
          text: st.text
        }))
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}${g.canonicalPath}#faq`,
        mainEntity: g.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${g.homeHref}` },
          { '@type': 'ListItem', position: 2, name: g.tag, item: `${SITE_URL}${g.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      g.relPath,
      renderSubpageLayout({
        lang: g.lang,
        title: g.title,
        description: g.description,
        canonicalPath: g.canonicalPath,
        alternates: g.alternates,
        schemaGraph,
        mainHtml
      })
    );
  });

  console.log('[SSG] Generados 8 hubs editoriales bilingües (Compositores + Guía HowTo Identificador).');
}

/**
 * Paso 5: Genera páginas de Privacidad y Contacto (ES y EN) con fechas y Organization.
 */
function generateTrustPages() {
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
          dateModified: TODAY,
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
      <p><strong>Última actualización:</strong> <time datetime="${TODAY}">${TODAY}</time>. En <strong>TuneIn Cinema &amp; Jazz</strong> respetamos tu privacidad al máximo. Esta aplicación es gratuita, no requiere registro ni recopila datos personales identificables.</p>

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
          dateModified: TODAY,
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
      <p><strong>Last updated:</strong> <time datetime="${TODAY}">${TODAY}</time>. <strong>TuneIn Cinema &amp; Jazz</strong> is built with privacy first: no accounts, no sign-ups, and no invasive advertising trackers.</p>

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

  writeBoth(
    'contacto.html',
    renderSubpageLayout({
      lang: 'es',
      title: 'Contacto y Sugerencias — TuneIn Cinema & Jazz',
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
          dateModified: TODAY,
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
      <p><strong>Actualizado:</strong> <time datetime="${TODAY}">${TODAY}</time>. ¿Conoces una emisora online de bandas sonoras o jazz que deberíamos incluir? ¿Has detectado un corte en alguna señal o eres titular de una radio y deseas actualizar tu ficha?</p>

      <h2>Canales directos de atención</h2>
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
          dateModified: TODAY,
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
      <p><strong>Updated:</strong> <time datetime="${TODAY}">${TODAY}</time>. Know a great film score or jazz radio station we should feature? Spotted an offline stream, or represent a broadcaster wanting to update your listing?</p>

      <h2>Direct Contact Channels</h2>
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
 * Paso 6: Genera las 38 fichas individuales de emisora (19 ES + 19 EN) con estructura GEO completa
 * (títulos <= 62 chars, 2+ H2, lista estructurada UL, fecha <time> y hreflang recíprocos).
 */
function generateStationPages() {
  STATIONS.forEach((station) => {
    const isSoundtrack = station.group === 'soundtrack';
    const locationText = station.city && station.city !== 'Global' ? `${station.city} (${station.country})` : station.country;
    const relatedStations = STATIONS.filter((s) => s.group === station.group && s.id !== station.id).slice(0, 6);

    const esPath = `/emisoras/${station.id}.html`;
    const enPath = `/en/stations/${station.id}.html`;
    const alternates = [
      { lang: 'es', path: esPath },
      { lang: 'en', path: enPath },
      { lang: 'x-default', path: esPath }
    ];

    ['es', 'en'].forEach((lang) => {
      const isEn = lang === 'en';
      const homeHref = isEn ? '/en/' : '/';
      const catPath = isEn
        ? isSoundtrack
          ? '/en/soundtracks.html'
          : '/en/jazz.html'
        : isSoundtrack
          ? '/bandas-sonoras.html'
          : '/jazz.html';
      const catName = isEn
        ? isSoundtrack
          ? 'Film Soundtracks & Cinema'
          : 'Jazz, Bebop & Swing'
        : isSoundtrack
          ? 'Bandas Sonoras & Cine'
          : 'Jazz, Bebop & Swing';

      const desc = getStationDesc(station, lang);
      const genre = getStationGenre(station, lang);
      const canonicalPath = isEn ? enPath : esPath;
      const relFilePath = isEn ? `en/stations/${station.id}.html` : `emisoras/${station.id}.html`;

      const pageTitle = fitTitle(
        isEn
          ? `${station.name} Live Radio — Free Stream`
          : `Escuchar ${station.name} en Directo Gratis`,
        60
      );

      const metaDesc = fitMetaDescription(
        isEn
          ? `Listen free to ${station.name} live online (${locationText}). ${genre}. ${desc}`
          : `Escucha ${station.name} en directo online gratis (${locationText}). ${genre}. ${desc}`,
        148
      );

      const protocolLabel =
        station.protocol === 'hls'
          ? isEn
            ? 'Adaptive High-Definition HLS (.m3u8)'
            : 'HLS Adaptativo (.m3u8) en alta definición'
          : isEn
            ? 'Direct Low-Latency MP3/AAC Stream'
            : 'Streaming directo MP3/AAC de baja latencia';

      const metadataInfo = station.hasLiveMetadata
        ? isEn
          ? 'This station features real-time digital metadata connected through our CORS-free proxy, automatically displaying track titles, composers, and official artwork.'
          : 'Esta emisora dispone de metadatos digitales en tiempo real conectados a nuestro proxy sin CORS, mostrando título, compositor y carátula oficial al instante.'
        : station.isAnalog
          ? isEn
            ? 'As a traditional FM/public radio broadcast, it includes live EPG program schedules (Spain time) and supports our built-in Shazam acoustic track identifier.'
            : 'Al ser una emisora de señal analógica/FM tradicional, incluye guía de programación EPG en horario de España y soporte para el identificador acústico tipo Shazam.'
          : isEn
            ? 'Fully compatible with our built-in AHA Music & Shazam acoustic identifier so you can recognize any playing song and open it on Spotify or YouTube in seconds.'
            : 'Compatible con nuestro identificador acústico integrado tipo AHA Music y Shazam para descubrir al momento la canción y compositor que están sonando.';

      const inlineAudioHtml =
        station.protocol === 'mp3'
          ? `
        <div class="station-inline-player">
          <p class="station-inline-label">${isEn ? `Quick direct playback (${escHtml(station.name)}):` : `Reproducción rápida directa (${escHtml(station.name)}):`}</p>
          <audio controls preload="none" src="${escHtml(station.streamUrl)}" class="station-native-audio">
            ${isEn ? 'Your browser does not support HTML5 audio.' : 'Tu navegador no soporta audio HTML5.'}
          </audio>
        </div>`
          : '';

      const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="${isEn ? 'Breadcrumb' : 'Ruta de navegación'}">
      <a href="${homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span>
      <a href="${catPath}">${escHtml(catName)}</a> <span aria-hidden="true">/</span>
      <span>${escHtml(station.name)}</span>
    </nav>

    <article class="station-detail-hero">
      <div class="station-detail-media">
        <img src="/${escHtml(station.logo)}" alt="${escHtml(buildStationAlt(station, lang))}" class="station-detail-logo" width="320" height="180" />
      </div>
      <div class="station-detail-content">
        <span class="hero-tag">${escHtml(catName)} · ${escHtml(locationText)}</span>
        <h1 class="hero-title">${isEn ? `Listen to <span>${escHtml(station.name)}</span> Live Online` : `Escuchar <span>${escHtml(station.name)}</span> en Directo Online`}</h1>
        <p class="hero-desc">${escHtml(desc)}</p>
        <p class="station-detail-extra">${escHtml(metadataInfo)}</p>

        <dl class="station-specs-grid">
          <div class="spec-item"><dt>${isEn ? 'Dial / Reference' : 'Dial / Referencia'}</dt><dd>${escHtml(station.dial)}</dd></div>
          <div class="spec-item"><dt>${isEn ? 'Music Genre' : 'Género Musical'}</dt><dd>${escHtml(genre)}</dd></div>
          <div class="spec-item"><dt>${isEn ? 'Location' : 'Ubicación'}</dt><dd>${escHtml(locationText)}</dd></div>
          <div class="spec-item"><dt>${isEn ? 'Audio Signal' : 'Señal de Audio'}</dt><dd>${escHtml(protocolLabel)}</dd></div>
        </dl>

        <div class="subpage-hero-actions">
          <a href="${homeHref}#${escHtml(station.id)}" class="subpage-play-cta">${isEn ? `▶ Open ${escHtml(station.name)} in Full Live Player` : `▶ Abrir ${escHtml(station.name)} en el Reproductor Completo`}</a>
          ${station.website ? `<a href="${escHtml(station.website)}" target="_blank" rel="noopener noreferrer" class="subpage-secondary-cta">${isEn ? '🌐 Official Station Website' : '🌐 Web Oficial de la Emisora'}</a>` : ''}
        </div>
        <div class="station-share-bar" aria-label="${isEn ? 'Share or embed station' : 'Compartir o incrustar emisora'}">
          <span class="station-share-label">${isEn ? 'Share / Embed:' : 'Compartir / Incrustar:'}</span>
          <a class="station-share-pill" href="https://wa.me/?text=${encodeURIComponent((isEn ? `Listen free to ${station.name} live ad-free: ` : `Escucha gratis ${station.name} en directo sin anuncios: `) + `${SITE_URL}${canonicalPath}`)}" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>
          <a class="station-share-pill" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(isEn ? `Listening live to ${station.name} free & ad-free` : `Escuchando ${station.name} en directo gratis y sin anuncios`)}&amp;url=${encodeURIComponent(`${SITE_URL}${canonicalPath}`)}" target="_blank" rel="noopener noreferrer">𝕏 ${isEn ? 'Post' : 'Compartir'}</a>
          <a class="station-share-pill" href="${isEn ? '/en/widget.html' : '/widget.html'}?station=${escHtml(station.id)}">🧩 ${isEn ? 'Embed Player' : 'Incrustar en tu Web'}</a>
        </div>
        <p class="geo-freshness-meta">${isEn ? 'Verified live stream · Updated' : 'Emisión verificada · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
        ${inlineAudioHtml}
      </div>
    </article>

    <section class="station-guide-card" aria-labelledby="station-guide-heading">
      <h2 id="station-guide-heading">${isEn ? `How to Stream ${escHtml(station.name)} & Identify Playing Tracks` : `Cómo escuchar ${escHtml(station.name)} e identificar canciones`}</h2>
      <ul>
        <li><strong>${isEn ? 'Zero pre-roll ads or registration:' : 'Sin anuncios previos ni registro:'}</strong> ${isEn ? `Open ${escHtml(station.name)} directly from desktop, Android, or iOS via our Progressive Web App.` : `Sintoniza ${escHtml(station.name)} al instante desde ordenador, Android o iOS sin instalar apps pesadas.`}</li>
        <li><strong>${isEn ? 'Real-time track discovery:' : 'Identificación de canciones en vivo:'}</strong> ${escHtml(metadataInfo)}</li>
        <li><strong>${isEn ? 'Independent Sleep Timer:' : 'Temporizador de apagado (Sleep Timer):'}</strong> ${isEn ? 'Set 15, 30, 45, or 60 minutes in the main player to study, work, or fall asleep effortlessly.' : 'Programa 15, 30, 45 o 60 minutos en el reproductor principal para estudiar, trabajar o dormir.'}</li>
      </ul>
    </section>

    <section class="related-stations-section" aria-labelledby="related-heading">
      <div class="section-title-wrap">
        <h2 class="section-title" id="related-heading">${isEn ? `More Recommended ${escHtml(catName)} Stations` : `Otras Emisoras Recomendadas de ${escHtml(catName)}`}</h2>
      </div>
      <div class="related-links-grid">
        ${relatedStations
          .map(
            (rel) => `
          <a href="${getStationDetailHref(rel, lang)}" class="related-station-pill">
            <img src="/${escHtml(rel.logo)}" alt="${escHtml(buildStationAlt(rel, lang))}" class="related-pill-logo" width="64" height="36" loading="lazy" />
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
          '@id': `${SITE_URL}${canonicalPath}#station`,
          name: station.name,
          url: `${SITE_URL}${canonicalPath}`,
          sameAs: station.website || undefined,
          description: desc,
          genre,
          image: `${SITE_URL}/${station.logo}`,
          areaServed: locationText,
          inLanguage: lang
        },
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}${canonicalPath}#page`,
          url: `${SITE_URL}${canonicalPath}`,
          name: pageTitle,
          dateModified: TODAY,
          inLanguage: lang,
          publisher: { '@id': `${SITE_URL}/#organization` }
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${homeHref}` },
            { '@type': 'ListItem', position: 2, name: catName, item: `${SITE_URL}${catPath}` },
            { '@type': 'ListItem', position: 3, name: station.name, item: `${SITE_URL}${canonicalPath}` }
          ]
        }
      ];

      writeBoth(
        relFilePath,
        renderSubpageLayout({
          lang,
          title: pageTitle,
          description: metaDesc,
          canonicalPath,
          alternates,
          schemaGraph,
          mainHtml
        })
      );
    });
  });

  console.log(`[SSG] Generadas ${STATIONS.length * 2} fichas individuales bilingües optimizadas para SEO y GEO.`);
}

/**
 * Paso 6.5: Genera 6 páginas interactivas y de captación de tráfico (ES y EN):
 * - Radio Pomodoro interactiva (/pomodoro-radio.html <-> /en/pomodoro-radio.html)
 * - Generador de Widget Embebible (/widget.html <-> /en/widget.html)
 * - Comparativa Alternativa a TuneIn sin anuncios (/alternativa-tunein-sin-anuncios.html <-> /en/ad-free-tunein-alternative.html)
 */
function generateGrowthToolPages() {
  // 1. Radio Pomodoro interactiva (ES & EN)
  [
    {
      lang: 'es',
      relPath: 'pomodoro-radio.html',
      canonicalPath: '/pomodoro-radio.html',
      title: 'Radio Pomodoro Online Gratis — Estudiar sin Anuncios',
      description: 'Temporizador Pomodoro interactivo (25/5 y 50/10 min) con emisoras de bandas sonoras y jazz instrumental en directo sin anuncios para estudiar mejor.',
      tag: 'Herramienta Gratuita · Pomodoro + Radio',
      h1: '<span>Radio Pomodoro</span> Online Gratis con Bandas Sonoras y Jazz',
      intro: 'Combina bloques de enfoque Pomodoro (25/5, 50/10 o 15/3 min) con nuestras mejores emisoras instrumentales de bandas sonoras y jazz acústico. Sin anuncios previos que corten tu concentración y con aviso sonoro suave al terminar cada bloque.',
      homeHref: '/'
    },
    {
      lang: 'en',
      relPath: 'en/pomodoro-radio.html',
      canonicalPath: '/en/pomodoro-radio.html',
      title: 'Ad-Free Pomodoro Radio Timer — Study & Focus Music',
      description: 'Free interactive Pomodoro timer (25/5 & 50/10 min) paired with live ad-free film soundtrack and instrumental jazz radio for deep study and work.',
      tag: 'Free Tool · Pomodoro + Live Radio',
      h1: 'Ad-Free <span>Pomodoro Radio</span> Timer with Film Scores &amp; Jazz',
      intro: 'Pair classic Pomodoro focus blocks (25/5, 50/10, or 15/3 min) with live vocal-free film soundtrack and acoustic jazz radio. Zero pre-roll commercials, gentle Web Audio completion chime, and optional auto-pause on breaks.',
      homeHref: '/en/'
    }
  ].forEach((p) => {
    const isEn = p.lang === 'en';
    const alternates = [
      { lang: 'es', path: '/pomodoro-radio.html' },
      { lang: 'en', path: '/en/pomodoro-radio.html' },
      { lang: 'x-default', path: '/pomodoro-radio.html' }
    ];
    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${p.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(p.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(p.tag)}</span>
      <h1 class="hero-title">${p.h1}</h1>
      <p class="hero-desc">${escHtml(p.intro)}</p>
      <p class="geo-freshness-meta">${isEn ? 'Interactive free tool · Updated' : 'Herramienta interactiva gratuita · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

    <section class="tool-interactive-card" aria-labelledby="pomo-tool-heading">
      <div class="pomo-header-row">
        <h2 id="pomo-tool-heading" style="margin:0;font-size:1.15rem;color:#fff;">${isEn ? 'Focus Timer & Live Stream' : 'Temporizador de Enfoque y Emisión'}</h2>
        <span class="pomo-phase-badge" id="pomo-phase-badge">${isEn ? '🎯 FOCUS SESSION' : '🎯 BLOQUE DE ENFOQUE'}</span>
        <span style="font-size:0.85rem;color:var(--text-muted);">${isEn ? 'Completed:' : 'Completados:'} <strong id="pomo-sessions-count" style="color:#fde68a;">0</strong></span>
      </div>

      <div class="pomo-presets-row" role="group" aria-label="${isEn ? 'Timer presets' : 'Modos Pomodoro'}">
        <button type="button" class="pomo-preset-btn active" data-work="25" data-break="5">25 / 5 ${isEn ? 'Classic' : 'Clásico'}</button>
        <button type="button" class="pomo-preset-btn" data-work="50" data-break="10">50 / 10 ${isEn ? 'Deep Work' : 'Profundo'}</button>
        <button type="button" class="pomo-preset-btn" data-work="15" data-break="3">15 / 3 Sprint</button>
      </div>

      <div class="pomo-time-display" id="pomo-time-display" role="timer" aria-live="off">25:00</div>

      <div class="pomo-actions-row">
        <button type="button" class="subpage-play-cta" id="pomo-start-btn">${isEn ? '▶ Start Focus' : '▶ Iniciar Enfoque'}</button>
        <button type="button" class="subpage-secondary-cta" id="pomo-reset-btn">${isEn ? '↺ Reset' : '↺ Reiniciar'}</button>
      </div>

      <div class="pomo-radio-bar">
        <div style="flex:1;min-width:220px;">
          <label for="pomo-station-select" style="display:block;font-size:0.78rem;color:#fde68a;font-weight:700;margin-bottom:0.35rem;">${isEn ? 'Focus Radio Station (Ad-Free):' : 'Emisora de Enfoque (Sin Anuncios):'}</label>
          <select id="pomo-station-select" class="tool-select"></select>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.4rem;align-items:flex-end;">
          <button type="button" class="subpage-secondary-cta" id="pomo-radio-toggle">${isEn ? '▶ Play Radio' : '▶ Escuchar Radio'}</button>
          <span id="pomo-radio-status" style="font-size:0.78rem;color:var(--text-muted);">${isEn ? 'Ready to stream' : 'Lista para reproducir'}</span>
        </div>
      </div>

      <label style="display:inline-flex;align-items:center;gap:0.5rem;font-size:0.86rem;color:var(--text-muted);cursor:pointer;">
        <input type="checkbox" id="pomo-pause-on-break">
        <span>${isEn ? 'Automatically pause radio during breaks and resume on focus' : 'Pausar la radio automáticamente durante el descanso y reanudar al volver'}</span>
      </label>
    </section>

    <article class="station-guide-card">
      <h2>${isEn ? 'Why Pomodoro + Film Scores Works So Well' : 'Por qué combinar Pomodoro con Bandas Sonoras y Jazz funciona'}</h2>
      <ul>
        <li><strong>${isEn ? 'Zero distracting lyrics:' : 'Sin letras que compitan al leer:'}</strong> ${isEn ? 'Film scores and instrumental jazz keep mental momentum steady during deep reading or coding.' : 'Las partituras cinematográficas y el jazz acústico mantienen el ritmo mental sin distraer la comprensión lectora.'}</li>
        <li><strong>${isEn ? 'No commercial interruptions:' : 'Cero cortes publicitarios:'}</strong> ${isEn ? 'Unlike ad-supported video playlists, live curated streams avoid sudden loud ads mid-block.' : 'A diferencia de YouTube o radios comerciales, evita anuncios bruscos a mitad de un bloque de estudio.'}</li>
        <li><strong>${isEn ? 'Full 19-station player:' : 'Catálogo completo de 19 emisoras:'}</strong> <a href="${p.homeHref}">${isEn ? 'Explore all Film Score & Jazz stations →' : 'Explorar las 19 emisoras en el reproductor principal →'}</a></li>
      </ul>
    </article>`;

    const schemaGraph = [
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}${p.canonicalPath}#webapp`,
        name: fitTitle(p.title, 62),
        url: `${SITE_URL}${p.canonicalPath}`,
        description: fitMetaDescription(p.description, 150),
        applicationCategory: 'ProductivityApplication',
        operatingSystem: 'All',
        inLanguage: p.lang,
        dateModified: TODAY,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        publisher: { '@id': `${SITE_URL}/#organization` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${p.homeHref}` },
          { '@type': 'ListItem', position: 2, name: p.tag, item: `${SITE_URL}${p.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      p.relPath,
      renderSubpageLayout({
        lang: p.lang,
        title: p.title,
        description: p.description,
        canonicalPath: p.canonicalPath,
        alternates,
        schemaGraph,
        mainHtml,
        extraScripts: ['/js/stations.js', '/js/player.js', '/js/pomodoro-radio.js']
      })
    );
  });

  // 2. Generador de Widget Embebible (ES & EN)
  [
    {
      lang: 'es',
      relPath: 'widget.html',
      canonicalPath: '/widget.html',
      title: 'Widget de Radio Online Gratis para tu Web o Notion',
      description: 'Incrusta gratis un reproductor ligero de bandas sonoras o jazz en tu blog, web o Notion con un código iframe listo para copiar y sin anuncios.',
      tag: 'Recurso Gratuito · Widget Embebible',
      h1: '<span>Widget Embebible</span> de Radio Gratis para Blogs y Notion',
      intro: 'Añade música de cine o jazz en directo a tu blog, portafolio, web de emisora o página de Notion en 10 segundos. Elige cualquiera de nuestras 19 emisoras verificadas y copia el código HTML.',
      homeHref: '/'
    },
    {
      lang: 'en',
      relPath: 'en/widget.html',
      canonicalPath: '/en/widget.html',
      title: 'Free Embeddable Radio Player Widget for Blogs & Notion',
      description: 'Embed a lightweight, ad-free film soundtrack or jazz live radio player on your blog, website, or Notion workspace with a ready-to-paste iframe.',
      tag: 'Free Tool · Embeddable Widget',
      h1: 'Free <span>Embeddable Radio Widget</span> for Websites &amp; Notion',
      intro: 'Add ad-free film soundtracks or classic jazz streaming to your blog, website, or Notion dashboard in seconds. Pick any of our 19 verified live stations and paste the lightweight iframe snippet.',
      homeHref: '/en/'
    }
  ].forEach((w) => {
    const isEn = w.lang === 'en';
    const alternates = [
      { lang: 'es', path: '/widget.html' },
      { lang: 'en', path: '/en/widget.html' },
      { lang: 'x-default', path: '/widget.html' }
    ];
    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${w.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(w.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(w.tag)}</span>
      <h1 class="hero-title">${w.h1}</h1>
      <p class="hero-desc">${escHtml(w.intro)}</p>
      <p class="geo-freshness-meta">${isEn ? 'Free embed widget · Updated' : 'Widget gratuito · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

    <section class="tool-interactive-card" aria-labelledby="widget-builder-heading">
      <h2 id="widget-builder-heading" style="margin:0;font-size:1.2rem;color:#fff;">${isEn ? 'Configure & Copy Your Embed Code' : 'Configura y copia tu código de incrustación'}</h2>

      <div class="widget-controls-grid">
        <div class="widget-field">
          <label for="widget-station-select">${isEn ? 'Default Station' : 'Emisora inicial'}</label>
          <select id="widget-station-select" class="tool-select"></select>
        </div>
        <div class="widget-field">
          <label for="widget-lang-select">${isEn ? 'Widget Language' : 'Idioma del widget'}</label>
          <select id="widget-lang-select" class="tool-select">
            <option value="es">Español (ES)</option>
            <option value="en">English (EN)</option>
          </select>
        </div>
      </div>

      <div class="widget-preview-box">
        <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:0.65rem;">${isEn ? 'Live Preview (interactive):' : 'Vista previa en directo (interactiva):'}</p>
        <iframe id="widget-preview-iframe" src="/embed.html?station=movies-on-radio&amp;lang=${w.lang}" title="TuneIn Cinema &amp; Jazz Embed Preview" width="100%" height="112" style="border:0;border-radius:14px;overflow:hidden;max-width:680px;" loading="lazy"></iframe>
      </div>

      <div class="widget-field">
        <label for="widget-embed-code">${isEn ? 'HTML <iframe> Code (WordPress, Ghost, HTML, Notion):' : 'Código HTML <iframe> (WordPress, Blogger, HTML, Notion):'}</label>
        <textarea id="widget-embed-code" class="tool-code-box" readonly></textarea>
      </div>

      <div class="subpage-hero-actions" style="margin-top:0;">
        <button type="button" class="subpage-play-cta" id="widget-copy-btn">${isEn ? '📋 Copy Embed Code' : '📋 Copiar Código HTML'}</button>
        <a href="${w.homeHref}" class="subpage-secondary-cta">${isEn ? '🎧 Open Full Player' : '🎧 Abrir Reproductor Completo'}</a>
      </div>
    </section>

    <article class="station-guide-card">
      <h2>${isEn ? 'How to Embed in Notion or WordPress' : 'Cómo incrustarlo en Notion o WordPress'}</h2>
      <ul>
        <li><strong>Notion:</strong> ${isEn ? 'Type <code>/embed</code> and paste the iframe URL <code>https://tunein-cinema-jazz.vercel.app/embed.html?station=movies-on-radio&amp;lang=en</code>.' : 'Escribe <code>/embed</code> y pega directamente la URL <code>https://tunein-cinema-jazz.vercel.app/embed.html?station=movies-on-radio&amp;lang=es</code>.'}</li>
        <li><strong>WordPress / HTML:</strong> ${isEn ? 'Add a Custom HTML block and paste the complete <code>&lt;iframe&gt;</code> snippet above.' : 'Añade un bloque «HTML personalizado» y pega el código <code>&lt;iframe&gt;</code> completo.'}</li>
        <li><strong>${isEn ? 'Lightweight & free:' : 'Ligero y gratuito:'}</strong> ${isEn ? 'No API key required, lazy-loaded HLS engine, and zero pre-roll ads.' : 'Sin clave API, carga diferida de HLS y cero anuncios previos.'}</li>
      </ul>
    </article>`;

    const schemaGraph = [
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}${w.canonicalPath}#page`,
        url: `${SITE_URL}${w.canonicalPath}`,
        name: fitTitle(w.title, 62),
        description: fitMetaDescription(w.description, 150),
        inLanguage: w.lang,
        dateModified: TODAY,
        publisher: { '@id': `${SITE_URL}/#organization` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${w.homeHref}` },
          { '@type': 'ListItem', position: 2, name: w.tag, item: `${SITE_URL}${w.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      w.relPath,
      renderSubpageLayout({
        lang: w.lang,
        title: w.title,
        description: w.description,
        canonicalPath: w.canonicalPath,
        alternates,
        schemaGraph,
        mainHtml,
        extraScripts: ['/js/stations.js', '/js/widget-builder.js']
      })
    );
  });

  // 3. Comparativa Alternativa a TuneIn sin anuncios (ES & EN)
  [
    {
      lang: 'es',
      relPath: 'alternativa-tunein-sin-anuncios.html',
      canonicalPath: '/alternativa-tunein-sin-anuncios.html',
      title: 'Alternativa a TuneIn Gratis y sin Anuncios — Cinema & Jazz',
      description: 'Compara TuneIn Cinema & Jazz frente a apps tradicionales de radio con anuncios previos: sin registro, 19 emisoras de cine y jazz, ID Shazam y PWA.',
      tag: 'Comparativa · Radio Online sin Anuncios',
      h1: '<span>Alternativa a TuneIn</span> Gratis y sin Anuncios para Cine y Jazz',
      intro: 'Si te cansan las cuñas publicitarias previas de 30 segundos, los muros de registro o las apps pesadas al cambiar de emisora, TuneIn Cinema & Jazz ofrece una experiencia directa, especializada en bandas sonoras y jazz, 100 % gratuita y sin anuncios propios.',
      homeHref: '/'
    },
    {
      lang: 'en',
      relPath: 'en/ad-free-tunein-alternative.html',
      canonicalPath: '/en/ad-free-tunein-alternative.html',
      title: 'Free Ad-Free TuneIn Alternative for Film Scores & Jazz',
      description: 'Compare TuneIn Cinema & Jazz vs traditional ad-heavy radio apps: zero pre-roll ads, no sign-up, 19 curated score & jazz stations, song ID & timer.',
      tag: 'Comparison · Ad-Free Web Radio',
      h1: 'Free <span>Ad-Free TuneIn Alternative</span> for Film Scores &amp; Jazz',
      intro: 'Tired of 30-second pre-roll commercials, forced account pop-ups, and bloated radio apps? TuneIn Cinema & Jazz delivers instant, curated streaming across 19 film soundtrack and classic jazz stations—100% free with zero platform ads.',
      homeHref: '/en/'
    }
  ].forEach((a) => {
    const isEn = a.lang === 'en';
    const alternates = [
      { lang: 'es', path: '/alternativa-tunein-sin-anuncios.html' },
      { lang: 'en', path: '/en/ad-free-tunein-alternative.html' },
      { lang: 'x-default', path: '/alternativa-tunein-sin-anuncios.html' }
    ];
    const mainHtml = `
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="${a.homeHref}">${isEn ? 'Home' : 'Inicio'}</a> <span aria-hidden="true">/</span> <span>${escHtml(a.tag)}</span>
    </nav>

    <section class="hero-banner">
      <span class="hero-tag">${escHtml(a.tag)}</span>
      <h1 class="hero-title">${a.h1}</h1>
      <p class="hero-desc">${escHtml(a.intro)}</p>
      <div class="subpage-hero-actions">
        <a href="${a.homeHref}" class="subpage-play-cta">${isEn ? '▶ Launch Ad-Free Player Now' : '▶ Abrir Reproductor sin Anuncios'}</a>
        <a href="${isEn ? '/en/pomodoro-radio.html' : '/pomodoro-radio.html'}" class="subpage-secondary-cta">${isEn ? '⏱️ Try Pomodoro Radio →' : '⏱️ Probar Radio Pomodoro →'}</a>
      </div>
      <p class="geo-freshness-meta">${isEn ? 'Objective feature comparison · Updated' : 'Comparativa técnica objetiva · Actualizado'}: <time datetime="${TODAY}">${TODAY}</time></p>
    </section>

    <section class="geo-comparison-section" aria-labelledby="alt-comp-heading">
      <h2 class="section-title" id="alt-comp-heading">${isEn ? 'Feature Comparison: TuneIn Cinema & Jazz vs Ad-Supported Radio Apps' : 'Comparativa: TuneIn Cinema & Jazz frente a apps comerciales'}</h2>
      <div class="geo-comparison-wrap">
        <table class="geo-comparison-table">
          <thead>
            <tr>
              <th>${isEn ? 'Feature' : 'Característica'}</th>
              <th>TuneIn Cinema &amp; Jazz</th>
              <th>${isEn ? 'Traditional Ad-Supported Radio Apps' : 'Apps de radio comerciales con anuncios'}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>${isEn ? 'Pre-roll audio ads' : 'Anuncios previos al reproducir'}</strong></td>
              <td>${isEn ? 'None (instant playback)' : 'Ninguno (reproducción inmediata)'}</td>
              <td>${isEn ? 'Frequent 15–30s pre-roll ads on station switch' : 'Cuñas frecuentes de 15–30 s al cambiar de emisora'}</td>
            </tr>
            <tr>
              <td><strong>${isEn ? 'Account / Sign-up' : 'Registro obligatorio'}</strong></td>
              <td>${isEn ? 'Not required (local favorites)' : 'No requerido (favoritos locales)'}</td>
              <td>${isEn ? 'Usually prompts for login or paid subscription' : 'Suelen pedir cuenta o suscripción premium'}</td>
            </tr>
            <tr>
              <td><strong>${isEn ? 'Built-in Song Identifier' : 'Identificador acústico integrado'}</strong></td>
              <td>${isEn ? 'Live metadata proxy + Shazam-style ID' : 'Proxy de metadatos + ID acústico tipo Shazam'}</td>
              <td>${isEn ? 'Usually limited to station-provided tags' : 'Limitado a lo que envíe la emisora'}</td>
            </tr>
            <tr>
              <td><strong>${isEn ? 'Independent Sleep Timer' : 'Temporizador de apagado independiente'}</strong></td>
              <td>${isEn ? 'Persists across station changes (15–60 min)' : 'No se reinicia al cambiar de radio (15–60 min)'}</td>
              <td>${isEn ? 'Often paywalled or resets on stream drop' : 'A menudo de pago o se corta con la señal'}</td>
            </tr>
            <tr>
              <td><strong>${isEn ? 'Pomodoro & Embed Widget' : 'Pomodoro y Widget embebible'}</strong></td>
              <td>${isEn ? 'Included free (/pomodoro-radio & /widget)' : 'Incluidos gratis (/pomodoro-radio y /widget)'}</td>
              <td>${isEn ? 'Not included' : 'No incluidos'}</td>
            </tr>
            <tr>
              <td><strong>${isEn ? 'Catalog Focus' : 'Enfoque del catálogo'}</strong></td>
              <td>${isEn ? '19 curated Film Score & Jazz stations' : '19 emisoras verificadas de Cine y Jazz'}</td>
              <td>${isEn ? 'Thousands of mixed general-interest stations' : 'Miles de emisoras generalistas sin curación'}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <article class="station-guide-card">
      <h2>${isEn ? 'Who Is TuneIn Cinema & Jazz Built For?' : '¿Para quién es ideal TuneIn Cinema & Jazz?'}</h2>
      <ul>
        <li><strong>${isEn ? 'Film score enthusiasts:' : 'Amantes de las bandas sonoras:'}</strong> ${isEn ? 'Direct access to 0N Movies, StreamingSoundtracks, Cinemix, CINEMUSIC France, Soundtrack Radio Station, and RNE Radio Clásica.' : 'Acceso directo a 0N Movies, StreamingSoundtracks, Cinemix, CINEMUSIC Francia, Soundtrack Radio Station y Radio Clásica RNE.'}</li>
        <li><strong>${isEn ? 'Students & deep workers:' : 'Estudiantes y teletrabajadores:'}</strong> ${isEn ? 'Study and code without loud ad breaks using our dedicated Pomodoro Radio and Vocal-Free Instrumental Jazz.' : 'Estudia y trabaja sin cortes usando Radio Pomodoro y emisoras instrumentales sin anuncios.'}</li>
        <li><strong>${isEn ? 'Classic & contemporary jazz listeners:' : 'Oyentes de jazz clásico y actual:'}</strong> ${isEn ? 'Stream TSF Jazz Paris, Jazz Radio BCN, JazzRadio 106.8 Berlin, Jazz Radio Classic, and Adroit Jazz in one lightweight PWA.' : 'Escucha TSF Jazz París, Jazz Radio BCN, JazzRadio 106.8 Berlin, Jazz Radio Classic y Adroit Jazz en una sola PWA ligera.'}</li>
      </ul>
    </article>`;

    const schemaGraph = [
      {
        '@type': 'Article',
        '@id': `${SITE_URL}${a.canonicalPath}#article`,
        headline: fitTitle(a.title, 62),
        description: fitMetaDescription(a.description, 150),
        datePublished: TODAY,
        dateModified: TODAY,
        inLanguage: a.lang,
        author: { '@id': `${SITE_URL}/#organization` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        image: OG_IMAGE_URL
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Inicio', item: `${SITE_URL}${a.homeHref}` },
          { '@type': 'ListItem', position: 2, name: a.tag, item: `${SITE_URL}${a.canonicalPath}` }
        ]
      }
    ];

    writeBoth(
      a.relPath,
      renderSubpageLayout({
        lang: a.lang,
        title: a.title,
        description: a.description,
        canonicalPath: a.canonicalPath,
        alternates,
        schemaGraph,
        mainHtml
      })
    );
  });

  console.log('[SSG] Generadas 6 páginas de crecimiento (Pomodoro Radio, Widget Embebible y Alternativa sin Anuncios).');
}

/**
 * Paso 7: Genera feed.xml (RSS 2.0) para lectores RSS, agregadores y descubrimiento automático.
 */
function generateRssFeedXml() {
  const pubDate = new Date().toUTCString();
  const highlights = [
    {
      title: 'Radio Pomodoro Online Gratis — Estudiar con Bandas Sonoras y Jazz',
      link: `${SITE_URL}/pomodoro-radio.html`,
      desc: 'Temporizador Pomodoro interactivo (25/5 y 50/10) conectado a emisoras instrumentales de cine y jazz sin anuncios.'
    },
    {
      title: 'Free Embeddable Radio Player Widget for Blogs & Notion',
      link: `${SITE_URL}/en/widget.html`,
      desc: 'Generate a free lightweight iframe embed for any of our 19 live film soundtrack and jazz stations.'
    },
    {
      title: 'Alternativa a TuneIn Gratis y sin Anuncios (Comparativa)',
      link: `${SITE_URL}/alternativa-tunein-sin-anuncios.html`,
      desc: 'Comparativa objetiva de TuneIn Cinema & Jazz frente a apps de radio comerciales con cuñas publicitarias.'
    },
    {
      title: 'Cómo Identificar Canciones que Suenan en la Radio Online',
      link: `${SITE_URL}/como-identificar-canciones-radio.html`,
      desc: 'Guía paso a paso para reconocer bandas sonoras y temas de jazz en directo con metadatos sin CORS e ID acústico.'
    },
    ...STATIONS.map((s) => ({
      title: `${s.name} (${s.dial}) — Live Online Radio`,
      link: `${SITE_URL}/en/stations/${s.id}.html`,
      desc: getStationDesc(s, 'en')
    }))
  ];

  const itemsXml = highlights
    .map(
      (item) => `    <item>
      <title>${escHtml(item.title)}</title>
      <link>${escHtml(item.link)}</link>
      <guid isPermaLink="true">${escHtml(item.link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escHtml(item.desc)}</description>
    </item>`
    )
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TuneIn Cinema &amp; Jazz — Live Film Soundtracks &amp; Jazz Radio</title>
    <link>${SITE_URL}/</link>
    <description>Ad-free live online radio PWA for film soundtracks, movie scores, and classic jazz with song identification, Pomodoro Radio, and embeddable widgets.</description>
    <language>es</language>
    <lastBuildDate>${pubDate}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  writeBoth('feed.xml', rssXml);
  console.log(`[SSG] feed.xml (RSS 2.0) generado con ${highlights.length} entradas.`);
}

/**
 * Paso 8: Genera sitemap.xml completo con las 68 URLs indexables y hreflang recíprocos.
 */
function generateSitemapXml() {
  const makePair = (esPath, enPath, priority, changefreq, includeImage = false) => {
    const alternates = [
      { lang: 'es', path: esPath },
      { lang: 'en', path: enPath },
      { lang: 'x-default', path: esPath }
    ];
    return [
      { loc: esPath, priority, changefreq, includeImage, alternates },
      { loc: enPath, priority, changefreq, includeImage, alternates }
    ];
  };

  const pairedEntries = [
    ...makePair('/', '/en/', '1.0', 'daily', true),
    ...makePair('/bandas-sonoras.html', '/en/soundtracks.html', '0.9', 'weekly'),
    ...makePair('/jazz.html', '/en/jazz.html', '0.9', 'weekly'),
    ...makePair('/pomodoro-radio.html', '/en/pomodoro-radio.html', '0.9', 'weekly'),
    ...makePair('/alternativa-tunein-sin-anuncios.html', '/en/ad-free-tunein-alternative.html', '0.85', 'weekly'),
    ...makePair('/widget.html', '/en/widget.html', '0.85', 'weekly'),
    ...makePair('/musica-para-estudiar.html', '/en/study-music-radio.html', '0.85', 'weekly'),
    ...makePair('/jazz-para-trabajar.html', '/en/jazz-for-work.html', '0.85', 'weekly'),
    ...makePair('/radio-para-dormir.html', '/en/sleep-radio.html', '0.85', 'weekly'),
    ...makePair('/radio-john-williams-hans-zimmer.html', '/en/john-williams-hans-zimmer-radio.html', '0.85', 'weekly'),
    ...makePair('/radio-ennio-morricone.html', '/en/ennio-morricone-radio.html', '0.85', 'weekly'),
    ...makePair('/radio-miles-davis-john-coltrane.html', '/en/miles-davis-john-coltrane-radio.html', '0.85', 'weekly'),
    ...makePair('/como-identificar-canciones-radio.html', '/en/how-to-identify-radio-songs.html', '0.85', 'weekly'),
    ...makePair('/privacidad.html', '/en/privacy.html', '0.5', 'monthly'),
    ...makePair('/contacto.html', '/en/contact.html', '0.5', 'monthly'),
    ...STATIONS.flatMap((s) => makePair(`/emisoras/${s.id}.html`, `/en/stations/${s.id}.html`, '0.8', 'weekly'))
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
  console.log(`[SSG] sitemap.xml actualizado con ${pairedEntries.length} URLs y etiquetas hreflang recíprocas.`);
}

prerenderHomepages();
generateCategoryPages();
generateUseCasePages();
generateEditorialHubPages();
generateGrowthToolPages();
generateTrustPages();
generateStationPages();
generateRssFeedXml();
generateSitemapXml();
