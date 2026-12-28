const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const request = require('supertest');
const { exportJWK, generateKeyPair, SignJWT } = require('jose');
const { createApp } = require('../app');
const { getConfig } = require('../config/environment');
const { Session } = require('../models');

const issuer = 'https://forum-example.cloudflareaccess.com';
const audience = 'a'.repeat(64);

test('admin Access refuses incomplete or invalid configuration', (t) => {
  const originalTeam = process.env.CF_ACCESS_TEAM_URL;
  const originalAudience = process.env.CF_ACCESS_AUD;
  t.after(() => {
    if (originalTeam === undefined) delete process.env.CF_ACCESS_TEAM_URL;
    else process.env.CF_ACCESS_TEAM_URL = originalTeam;
    if (originalAudience === undefined) delete process.env.CF_ACCESS_AUD;
    else process.env.CF_ACCESS_AUD = originalAudience;
  });
  delete process.env.CF_ACCESS_AUD;
  process.env.CF_ACCESS_TEAM_URL = issuer;
  assert.throws(() => getConfig(), /CF_ACCESS_AUD/);
  process.env.CF_ACCESS_AUD = audience;
  assert.deepEqual(getConfig().cloudflareAccess, { issuer, audience });
  process.env.CF_ACCESS_TEAM_URL = 'https://other.example';
  assert.throws(() => getConfig(), /CF_ACCESS_TEAM_URL/);
});

test('admin routes require a valid Access identity and the API still requires a Forum session', async (t) => {
  const dist = mkdtempSync(path.join(tmpdir(), 'forum-admin-access-'));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Forum</title>');
  const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
  const publicJwk = await exportJWK(publicKey);
  const fetchKeys = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(String(url), `${issuer}/cdn-cgi/access/certs`);
    return Response.json({ keys: [{ ...publicJwk, kid: 'forum-test', alg: 'RS256' }] });
  });
  const sign = (options = {}) => new SignJWT({ email: options.email ?? 'admin@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'forum-test' })
    .setIssuer(options.issuer || issuer)
    .setAudience(options.audience || audience)
    .setSubject('forum-admin')
    .setExpirationTime(options.expiration || '5m')
    .sign(options.key || privateKey);
  const app = request(createApp({
    frontendDist: dist,
    disableRateLimit: true,
    cloudflareAccess: { issuer, audience },
  }));

  for (const url of ['/admin', '/admin/login', '/ADMIN/dashboard', '/api/v1/admin', '/api/v1/admin/dashboard', '/api/v1/auth/me']) {
    const reply = await app.get(url).expect(403);
    assert.equal(reply.body.error.code, 'ADMIN_ACCESS_REQUIRED');
    assert.equal(reply.headers['cache-control'], 'private, no-store');
  }
  for (const [method, url] of [
    ['post', '/api/v1/auth/login'], ['post', '/api/v1/auth/logout'],
    ['patch', '/api/v1/auth/password'], ['patch', '/api/v1/auth/profile'],
  ]) {
    const reply = await app[method](url).expect(403);
    assert.equal(reply.body.error.code, 'ADMIN_ACCESS_REQUIRED');
  }
  assert.equal(fetchKeys.mock.callCount(), 0);

  const forgedKey = (await generateKeyPair('RS256')).privateKey;
  for (const options of [{ audience: 'b'.repeat(64) }, { issuer: 'https://other.example' }, { expiration: '1 sec ago' }, { key: forgedKey }, { email: '' }]) {
    await app.get('/admin/login').set('Cf-Access-Jwt-Assertion', await sign(options)).expect(403);
  }
  const validToken = await sign();
  await app.get('/admin/login').set('Cf-Access-Jwt-Assertion', validToken).expect(200);
  const response = await app.get('/api/v1/admin/dashboard').set('Cf-Access-Jwt-Assertion', validToken).expect(401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
  assert.equal(fetchKeys.mock.callCount(), 1);

  await app.get('/').expect(200);
  await app.get('/health/live').expect(200);
  t.mock.method(Session, 'create', async (record) => record);
  const csrf = await app.get('/api/v1/auth/csrf').expect(200);
  assert.match(csrf.body.data.csrfToken, /^[a-f0-9]{64}$/);
  for (const url of ['/api/v1/members/applications', '/api/v1/alumni/submissions', '/api/v1/contact']) {
    const reply = await app.post(url).expect(403);
    assert.equal(reply.body.error.code, 'CSRF_INVALID');
  }
});
