/**
 * @file api/now-playing.js
 * @description Función Serverless Proxy en Vercel para obtener metadatos en tiempo real
 * de las emisoras de radio sin bloqueos CORS en el navegador.
 * Normaliza respuestas de Icecast, Shoutcast, AzuraCast, RadioKing y StreamingSoundtracks,
 * devolviendo únicamente datos reales (sin texto de relleno ni placeholders).
 */

const http = require('http');
const https = require('https');

// Lista de cadenas genéricas o de relleno que nunca deben tratarse como metadatos reales
const PLACEHOLDER_PATTERNS = [
  /^unknown$/i,
  /^desconocido$/i,
  /^various(\s+artists)?$/i,
  /^varios(\s+artistas)?$/i,
  /^compositor\s+varios$/i,
  /^n\/a$/i,
  /^-+$/,
  /^\s*$/
];

/**
 * Limpia y valida un campo de metadatos. Devuelve cadena vacía si es placeholder o vacío.
 * @param {string} value
 * @returns {string}
 */
function sanitizeField(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed || trimmed.length < 2) return '';
  if (PLACEHOLDER_PATTERNS.some((rx) => rx.test(trimmed))) return '';
  return trimmed;
}

/**
 * Comprueba que la URL sea pública (HTTP/HTTPS) y bloquea destinos internos/privados (SSRF).
 * @param {string} rawUrl
 * @returns {URL|null}
 */
function validatePublicUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Descarga texto/JSON desde una URL externa manejando redirecciones y certificados de radios.
 * @param {string} targetUrl
 * @param {number} timeoutMs
 * @param {number} redirectCount
 * @returns {Promise<string>}
 */
function fetchRemoteText(targetUrl, timeoutMs = 6000, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 4) {
      return reject(new Error('Demasiadas redirecciones al consultar metadatos.'));
    }

    const parsed = validatePublicUrl(targetUrl);
    if (!parsed) {
      return reject(new Error('URL de metadatos no permitida o inválida.'));
    }

    const client = parsed.protocol === 'https:' ? https : http;
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TuneInCinemaJazz/2.1)',
        'Accept': 'application/json, text/plain, */*'
      },
      rejectUnauthorized: false
    };

    const req = client.get(targetUrl, options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = new URL(res.headers.location, targetUrl).toString();
        res.resume();
        return resolve(fetchRemoteText(nextUrl, timeoutMs, redirectCount + 1));
      }

      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`Servidor remoto respondió HTTP ${res.statusCode}`));
      }

      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
        // Límite de seguridad (512 KB) para evitar respuestas sobredimensionadas
        if (body.length > 524288) {
          req.destroy();
          reject(new Error('Respuesta de metadatos demasiado grande.'));
        }
      });
      res.on('end', () => resolve(body));
      res.on('error', reject);
    });

    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error('Tiempo de espera agotado consultando metadatos.'));
    });
  });
}

/**
 * Divide una cadena estándar Icecast ("Artista - Canción" o "Artista - Canción - Álbum")
 * sin inventar valores cuando alguna parte no existe.
 * @param {string} rawString
 * @returns {{ song: string, composer: string, album: string }}
 */
function parseIcecastTrack(rawString) {
  const cleaned = sanitizeField(rawString);
  if (!cleaned) return { song: '', composer: '', album: '' };

  const parts = cleaned.split(/\s+-\s+/);
  if (parts.length >= 3) {
    return {
      composer: sanitizeField(parts[0]),
      song: sanitizeField(parts[1]),
      album: sanitizeField(parts.slice(2).join(' - '))
    };
  }
  if (parts.length === 2) {
    return {
      composer: sanitizeField(parts[0]),
      song: sanitizeField(parts[1]),
      album: ''
    };
  }
  return {
    composer: '',
    song: cleaned,
    album: ''
  };
}

/**
 * Normaliza la respuesta JSON según el tipo de servidor de radio.
 * @param {string} metadataType
 * @param {Object} data
 * @returns {{ song: string, composer: string, album: string, artwork: string }}
 */
function normalizeMetadata(metadataType, data) {
  if (!data || typeof data !== 'object') {
    return { song: '', composer: '', album: '', artwork: '' };
  }

  // 1. StreamingSoundtracks (Red 24seven.FM)
  if (metadataType === 'sst' && data.track) {
    const rawArt = typeof data.artwork_url === 'string' ? data.artwork_url : '';
    const validArt = (rawArt && !/default|generic/i.test(rawArt)) ? rawArt : '';
    return {
      song: sanitizeField(data.track.title),
      composer: sanitizeField(data.track.artist),
      album: sanitizeField(data.track.album),
      artwork: validArt
    };
  }

  // 2. RadioKing (CINEMUSIC Francia)
  if (metadataType === 'radioking') {
    const validArt = (data.cover && !data.default_cover) ? data.cover : '';
    return {
      song: sanitizeField(data.title),
      composer: sanitizeField(data.artist),
      album: sanitizeField(data.album),
      artwork: validArt
    };
  }

  // 3. AzuraCast (Cinema Radio)
  if (metadataType === 'azuracast' && data.now_playing && data.now_playing.song) {
    const s = data.now_playing.song;
    const rawArt = typeof s.art === 'string' ? s.art : '';
    const validArt = (rawArt && !/default|generic/i.test(rawArt)) ? rawArt : '';
    return {
      song: sanitizeField(s.title || s.text),
      composer: sanitizeField(s.artist),
      album: sanitizeField(s.album),
      artwork: validArt
    };
  }

  // 4. Icecast (0N Movies, Cinemix y genéricos)
  if (data.icestats && data.icestats.source) {
    const sources = Array.isArray(data.icestats.source)
      ? data.icestats.source
      : [data.icestats.source];

    let targetSource = sources[0];
    if (metadataType === 'icecast_0n') {
      targetSource =
        sources.find((s) => s && s.listenurl && /0n-movies|movies/i.test(s.listenurl)) ||
        sources[0];
    }

    if (targetSource) {
      const rawTitle = targetSource.title || targetSource.yp_currently_playing || '';
      const parsed = parseIcecastTrack(rawTitle);
      return {
        song: parsed.song,
        composer: parsed.composer,
        album: parsed.album,
        artwork: ''
      };
    }
  }

  return { song: '', composer: '', album: '', artwork: '' };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const targetUrl = req.method === 'POST' ? req.body?.url : req.query?.url;
  const metadataType = (req.method === 'POST' ? req.body?.type : req.query?.type) || 'icecast';

  if (!targetUrl || typeof targetUrl !== 'string') {
    return res.status(400).json({ success: false, error: 'Missing required "url" parameter.' });
  }

  try {
    const rawBody = await fetchRemoteText(targetUrl);
    let parsedJson = null;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return res.status(200).json({
        success: true,
        hasRealMetadata: false,
        song: '',
        composer: '',
        album: '',
        artwork: ''
      });
    }

    const normalized = normalizeMetadata(metadataType, parsedJson);
    const hasRealMetadata = Boolean(normalized.song);

    return res.status(200).json({
      success: true,
      hasRealMetadata,
      song: normalized.song,
      composer: normalized.composer,
      album: normalized.album,
      artwork: normalized.artwork
    });
  } catch (err) {
    console.warn('[API /api/now-playing] Error obteniendo metadatos:', err.message);
    return res.status(200).json({
      success: false,
      hasRealMetadata: false,
      song: '',
      composer: '',
      album: '',
      artwork: '',
      error: err.message
    });
  }
};
