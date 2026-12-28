const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const { getConfig } = require('./config/environment');
const { fail, ok, errorHandler } = require('./lib/errors');
const { loadSession, csrf, csrfEndpoint, requireAdmin } = require('./middleware/session');
const { requireCloudflareAccess } = require('./middleware/cloudflareAccess');
const { authControllers } = require('./controllers/authController');
const { resourceControllers, makeCurrent, currentCommittee } = require('./controllers/resourceController');
const { submissionControllers, submitContact, readContact } = require('./controllers/submissionController');
const { summaries } = require('./controllers/summaryController');
const { uploader, serveMedia, uploadAdmin } = require('./services/media');
const { resources } = require('./services/resources');
function createApp(overrides = {}) {
  const config = getConfig(overrides);
  const app = express(); app.locals.config = config;
  app.disable('x-powered-by'); app.set('trust proxy', config.trustProxy); app.set('query parser', 'simple');
  app.use((req, res, next) => { req.id = randomUUID(); res.set('X-Request-ID', req.id); next(); });
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'], imgSrc: ["'self'", 'https:', 'data:', 'blob:'], connectSrc: ["'self'", ...config.origins], frameSrc: ['https://www.google.com', 'https://maps.google.com'], objectSrc: ["'none'"], upgradeInsecureRequests: config.production ? [] : null } }, crossOriginResourcePolicy: { policy: 'same-site' }, strictTransportSecurity: config.production ? undefined : false }));
  if (config.cloudflareAccess) {
    app.use([
      '/admin',
      '/api/v1/admin',
      '/api/v1/auth/login',
      '/api/v1/auth/logout',
      '/api/v1/auth/me',
      '/api/v1/auth/password',
      '/api/v1/auth/profile',
    ], requireCloudflareAccess(config.cloudflareAccess));
  }
  app.use(cors({ origin(origin, callback) { if (!origin || config.origins.includes(origin)) callback(null, true); else callback(Object.assign(new Error('This origin is not permitted.'), { status: 403, code: 'ORIGIN_FORBIDDEN' })); }, credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'X-CSRF-Token'], exposedHeaders: ['X-Request-ID'] }));
  app.use(express.json({ limit: '128kb' }));
  app.get('/health/live', (_req, res) => ok(res, { status: 'alive' }));
  app.get('/health/ready', (_req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ success: mongoose.connection.readyState === 1, data: { status: mongoose.connection.readyState === 1 ? 'ready' : 'not-ready' } }));
  const limit = (windowMs, max) => rateLimit({ windowMs, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, skip: () => config.disableRateLimit === true, handler: (_req, res) => res.status(429).json({ success: false, message: 'Too many requests. Please try again later.', error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } }) });
  app.use('/api', limit(15 * 60 * 1000, 600));
  const api = express.Router();
  api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(loadSession(config));
  api.get('/auth/csrf', limit(15 * 60 * 1000, 100), csrfEndpoint(config));
  api.use(csrf(config));
  const auth = authControllers(config);
  api.post('/auth/login', limit(15 * 60 * 1000, 10), auth.login);
  api.post('/auth/logout', auth.logout);
  api.get('/auth/me', requireAdmin, auth.me);
  api.patch('/auth/password', requireAdmin, limit(60 * 60 * 1000, 10), auth.password);
  api.patch('/auth/profile', requireAdmin, auth.profile);
  const upload = uploader(config);
  api.post('/members/applications', limit(60 * 60 * 1000, 5), upload, submissionControllers('member-applications', config).submit);
  api.post('/alumni/submissions', limit(60 * 60 * 1000, 5), upload, submissionControllers('alumni', config).submit);
  api.post('/contact', limit(60 * 60 * 1000, 10), submitContact);
  api.get('/committees/current', currentCommittee(config));
  api.get('/home-summary', summaries(config).home);
  for (const resource of Object.keys(resources).filter(name => !['contact', 'member-applications'].includes(name))) {
    const controller = resourceControllers(resource, config);
    api.get(`/${resource}`, controller.list(false));
    api.get(`/${resource}/:id`, controller.detail(false));
  }
  const admin = express.Router(); admin.use(requireAdmin);
  admin.get('/dashboard', summaries(config).dashboard);
  admin.post('/uploads', limit(60 * 60 * 1000, 100), upload, uploadAdmin(config));
  admin.get('/media/:filename', serveMedia({ config, privateAccess: true }));
  admin.patch('/committees/:id/make-current', makeCurrent);
  admin.patch('/member-applications/:id/review', submissionControllers('member-applications', config).review);
  admin.patch('/alumni/:id/review', submissionControllers('alumni', config).review);
  admin.patch('/contact/:id/read', readContact);
  for (const resource of Object.keys(resources)) {
    const controller = resourceControllers(resource, config);
    admin.get(`/${resource}`, controller.list(true));
    admin.get(`/${resource}/:id`, controller.detail(true));
    if (!['contact', 'member-applications'].includes(resource)) admin.post(`/${resource}`, controller.create);
    if (resource !== 'contact') admin.patch(`/${resource}/:id`, controller.update);
    admin.delete(`/${resource}/:id`, controller.remove);
  }
  api.use('/admin', admin);
  api.use((_req, _res) => fail(404, 'NOT_FOUND', 'API endpoint not found.'));
  app.use('/api/v1', api);
  app.use('/api', (_req, _res) => fail(404, 'NOT_FOUND', 'API endpoint not found. Use /api/v1.'));
  app.get('/uploads/:filename', serveMedia({ config }));
  app.use('/uploads', (_req, _res) => fail(404, 'NOT_FOUND', 'Image not found.'));
  const frontendDist = overrides.frontendDist || path.join(__dirname, '../frontend/dist');
  if (fs.existsSync(path.join(frontendDist, 'index.html'))) {
    const penaltyGame = path.join(frontendDist, 'penalty-shootout.html');
    const maintenance = process.env.MAINTENANCE_MODE === 'true';
    app.use(express.static(frontendDist, { index: false, maxAge: config.production ? '1h' : 0 }));
    app.get('/penalty-shootout', (_req, res) => res.sendFile(penaltyGame));
    app.get('/{*path}', (req, res, next) => {
      if (!req.accepts('html')) return next();
      if (maintenance && !/^\/admin(?:\/|$)/i.test(req.path)) {
        res.set({ 'Cache-Control': 'no-store', 'Retry-After': '300' });
        return res.status(503).sendFile(penaltyGame);
      }
      res.set('Cache-Control', 'no-cache');
      return res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }
  app.use((_req, _res) => fail(404, 'NOT_FOUND', 'Route not found.'));
  app.use(errorHandler);
  return app;
}
module.exports = createApp;
module.exports.createApp = createApp;
