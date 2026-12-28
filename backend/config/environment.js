const path = require('node:path');
const { randomBytes } = require('node:crypto');

function cloudflareAccessConfig() {
  const issuer = process.env.CF_ACCESS_TEAM_URL?.trim().replace(/\/$/, '');
  const audience = process.env.CF_ACCESS_AUD?.trim();
  if (!issuer && !audience) return null;
  if (!issuer || !/^https:\/\/[a-z0-9][a-z0-9-]*\.cloudflareaccess\.com$/.test(issuer)) {
    throw new Error('CF_ACCESS_TEAM_URL must be the HTTPS Cloudflare Access team URL.');
  }
  if (!audience || !/^[a-f0-9]{64}$/i.test(audience)) {
    throw new Error('CF_ACCESS_AUD must be the 64-character Cloudflare Access application audience tag.');
  }
  return { issuer, audience };
}

function getConfig(overrides = {}) {
  const production = (overrides.nodeEnv || process.env.NODE_ENV) === 'production';
  const secret = overrides.sessionSecret || process.env.SESSION_SECRET || (production ? '' : randomBytes(48).toString('hex'));
  if (production && (secret.length < 32 || /replace-with/.test(secret))) throw new Error('SESSION_SECRET must be a securely generated value of at least 32 characters.');
  const origins = (overrides.clientOrigin || process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map(value => value.trim()).filter(Boolean);
  if (production && origins.some(value => !value.startsWith('https://') || value.includes('*'))) throw new Error('CLIENT_ORIGIN must list explicit HTTPS origins in production.');
  const config = {
    production, sessionSecret: secret, origins,
    cloudflareAccess: cloudflareAccessConfig(),
    sessionHours: Number(process.env.SESSION_HOURS || 8),
    cookieSecure: production || process.env.COOKIE_SECURE === 'true',
    trustProxy: Number(process.env.TRUST_PROXY || 0),
    mediaStorage: process.env.MEDIA_STORAGE || 'disk',
    uploadDir: path.resolve(__dirname, '..', process.env.UPLOAD_DIR || './uploads'),
    maxImageMB: Number(process.env.MAX_IMAGE_MB || 5),
    publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, ''),
    ...overrides,
  };
  if (!['disk', 'mongodb'].includes(config.mediaStorage)) throw new Error('MEDIA_STORAGE must be disk or mongodb.');
  if (!Number.isFinite(config.sessionHours) || config.sessionHours <= 0 || config.sessionHours > 168) throw new Error('SESSION_HOURS must be between 1 and 168.');
  if (!Number.isInteger(config.trustProxy) || config.trustProxy < 0 || config.trustProxy > 5) throw new Error('TRUST_PROXY must be a known proxy-hop count from 0 to 5.');
  return config;
}
module.exports = { getConfig };
