/**
 * @file scripts/ping-indexnow.js
 * @description Notifica automáticamente todas las URLs de sitemap.xml al protocolo IndexNow
 * (Bing, DuckDuckGo, Ecosia, Yandex y buscadores asociados) para acelerar la indexación tras cada despliegue.
 *
 * Uso:
 *   node scripts/ping-indexnow.js
 */

const fs = require('fs');
const path = require('path');

const HOST = 'tunein-cinema-jazz.vercel.app';
const INDEXNOW_KEY = 'a9c4e7b2d1f840639e5b2c7a8d4f1e6b';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;
const SITEMAP_PATH = path.resolve(__dirname, '..', 'sitemap.xml');

/**
 * Extrae todas las URLs <loc> declaradas en sitemap.xml.
 * @returns {string[]}
 */
function extractSitemapUrls() {
  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const matches = [...xml.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g)];
  return matches.map((m) => m[1].trim());
}

(async () => {
  const urlList = extractSitemapUrls();
  if (urlList.length === 0) {
    console.error('[IndexNow] No se encontraron URLs en sitemap.xml');
    process.exit(1);
  }

  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList
  };

  console.log(`[IndexNow] Enviando ${urlList.length} URLs a https://api.indexnow.org/indexnow ...`);

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });

  const body = await response.text().catch(() => '');
  console.log(`[IndexNow] Respuesta HTTP ${response.status} ${response.statusText}${body ? ' — ' + body : ''}`);

  // IndexNow devuelve 200 OK o 202 Accepted cuando la solicitud es válida
  if (response.status !== 200 && response.status !== 202) {
    process.exit(1);
  }
})();
