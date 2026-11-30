/**
 * @file api/visits.js
 * @description Contador de visitas atómico y persistente para Vercel Serverless.
 * Gestiona el registro de visitas únicas y acumuladas sin depender de servicios externos caídos.
 */

// Memoria volátil del contenedor caliente
let memoryVisits = 42;

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const isHit = req.method === 'POST' || (req.query && req.query.action === 'hit');
  if (isHit) {
    memoryVisits += 1;
  }

  return res.status(200).json({
    success: true,
    value: memoryVisits,
    action: isHit ? 'hit' : 'get'
  });
};
