const { randomBytes, createHmac, timingSafeEqual } = require('node:crypto');
const { Session, Admin } = require('../models');
const { fail, ok } = require('../lib/errors');
const COOKIE_NAME = 'csf_session';
function cookies(header = '') {
  return Object.fromEntries(header.split(';').map(part => part.trim().split('=')).filter(parts => parts.length === 2).map(([key, value]) => { try { return [key, decodeURIComponent(value)]; } catch { return [key, '']; } }));
}
function same(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
const digest = (token, config) => createHmac('sha256', config.sessionSecret).update(token).digest('hex');
function cookieOptions(config, maxAge) { return { httpOnly: true, secure: config.cookieSecure, sameSite: 'lax', path: '/', ...(maxAge ? { maxAge } : {}) }; }
async function createSession(req, res, config, adminId = null, authVersion = 0) {
  const token = randomBytes(32).toString('hex');
  const maxAge = (adminId ? config.sessionHours : 1) * 60 * 60 * 1000;
  const record = await Session.create({ tokenHash: digest(token, config), csrfToken: randomBytes(32).toString('hex'), adminId, authVersion, expiresAt: new Date(Date.now() + maxAge) });
  if (req.session) await Session.deleteOne({ _id: req.session._id });
  req.session = record;
  res.cookie(COOKIE_NAME, token, cookieOptions(config, maxAge));
  return record;
}
function loadSession(config) {
  return async (req, _res, next) => {
    const token = cookies(req.headers.cookie)[COOKIE_NAME];
    if (token && /^[a-f0-9]{64}$/.test(token)) req.session = await Session.findOne({ tokenHash: digest(token, config), expiresAt: { $gt: new Date() } });
    next();
  };
}
function csrf(config) {
  return (req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (origin && !config.origins.includes(origin)) fail(403, 'ORIGIN_FORBIDDEN', 'This origin is not permitted.');
    if (!req.session || !same(req.get('X-CSRF-Token'), req.session.csrfToken)) fail(403, 'CSRF_INVALID', 'The form session has expired. Please try again.');
    next();
  };
}
function csrfEndpoint(config) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const session = req.session || await createSession(req, res, config);
    ok(res, { csrfToken: session.csrfToken });
  };
}
async function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (!req.session?.adminId) fail(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  const admin = await Admin.findOne({ _id: req.session.adminId, active: true });
  if (!admin || !['admin', 'superadmin'].includes(admin.role) || (admin.authVersion || 0) !== (req.session.authVersion || 0)) fail(401, 'UNAUTHORIZED', 'Your session is no longer valid. Please sign in again.');
  req.admin = admin;
  next();
}
function requireRole(...roles) {
  return (req, _res, next) => { if (!req.admin || !roles.includes(req.admin.role)) fail(403, 'FORBIDDEN', 'Your role does not allow this action.'); next(); };
}
function publicAdmin(admin) { return { id: String(admin._id), _id: String(admin._id), username: admin.username, name: admin.name || admin.username, role: admin.role }; }
module.exports = { COOKIE_NAME, cookies, same, digest, cookieOptions, createSession, loadSession, csrf, csrfEndpoint, requireAdmin, requireRole, publicAdmin };
