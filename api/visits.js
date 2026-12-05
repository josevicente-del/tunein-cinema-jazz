/**
 * @file api/visits.js
 * @description Proxy Serverless de Vercel para el contador persistente de visitas reales globales.
 * Ejecuta las peticiones desde el servidor de Vercel (inmune a bloqueos CORS o bloqueos de IP
 * en proveedores locales) contra almacenes persistentes en la nube:
 * 1. Principal: CountAPI (countapi.mileshilliard.com) — mantiene el histórico real acumulado.
 * 2. Respaldo: Abacus (abacus.jasoncameron.dev).
 * Garantiza persistencia real entre reinicios/cold starts de contenedores serverless.
 */

const https = require('https');

const COUNT_KEY = 'tunein_cinema_jazz_visits';
const PRIMARY_HIT = `https://countapi.mileshilliard.com/api/v1/hit/${COUNT_KEY}`;
const PRIMARY_GET = `https://countapi.mileshilliard.com/api/v1/get/${COUNT_KEY}`;
const SECONDARY_HIT = 'https://abacus.jasoncameron.dev/hit/tunein-cinema-jazz/visits';
const SECONDARY_GET = 'https://abacus.jasoncameron.dev/get/tunein-cinema-jazz/visits';

// Último valor real conocido en instancia caliente (solo respaldo de emergencia si ambos servicios fallan)
let lastKnownRealVisits = 0;

/**
 * Realiza una petición HTTPS GET con timeout estricto y parseo JSON seguro.
 * @param {string} url
 * @param {number} timeoutMs
 * @returns {Promise<number|null>}
 */
function fetchCounterValue(url, timeoutMs = 4500) {
  return new Promise((resolve) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'TuneInCinemaJazz/2.2 (Vercel Serverless)',
          'Accept': 'application/json'
        }
      },
      (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          return resolve(null);
        }

        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            const val = parseInt(parsed.value, 10);
            resolve(!isNaN(val) && val > 0 ? val : null);
          } catch {
            resolve(null);
          }
        });
        res.on('error', () => resolve(null));
      }
    );

    req.on('error', () => resolve(null));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(null);
    });
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const isHit = req.method === 'POST' || (req.query && req.query.action === 'hit');

  // 1. Proveedor persistente principal (CountAPI)
  const primaryUrl = isHit ? PRIMARY_HIT : PRIMARY_GET;
  const primaryVal = await fetchCounterValue(primaryUrl);
  if (primaryVal !== null) {
    lastKnownRealVisits = Math.max(lastKnownRealVisits, primaryVal);
    return res.status(200).json({
      success: true,
      value: primaryVal,
      action: isHit ? 'hit' : 'get',
      provider: 'countapi',
      persistent: true
    });
  }

  // 2. Proveedor persistente secundario (Abacus)
  const secondaryUrl = isHit ? SECONDARY_HIT : SECONDARY_GET;
  const secondaryVal = await fetchCounterValue(secondaryUrl);
  if (secondaryVal !== null) {
    // Nunca retroceder si ya conocemos un valor real superior en la sesión del contenedor
    const safeVal = Math.max(lastKnownRealVisits, secondaryVal);
    lastKnownRealVisits = safeVal;
    return res.status(200).json({
      success: true,
      value: safeVal,
      action: isHit ? 'hit' : 'get',
      provider: 'abacus',
      persistent: true
    });
  }

  // 3. Respaldo de emergencia solo si ambos proveedores cloud están momentáneamente caídos
  if (lastKnownRealVisits > 0) {
    if (isHit) lastKnownRealVisits += 1;
    return res.status(200).json({
      success: true,
      value: lastKnownRealVisits,
      action: isHit ? 'hit' : 'get',
      provider: 'fallback-cache',
      persistent: false
    });
  }

  return res.status(503).json({
    success: false,
    error: 'Servicios de contador temporalmente no disponibles.'
  });
};
