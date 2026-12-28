process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const mongoose = require('mongoose');
const request = require('supertest');
const sharp = require('sharp');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const createApp = require('../app');
const models = require('../models');
const { createAdmin } = require('../scripts/createAdmin');
const { randomBytes } = require('node:crypto');
const testPassword = () => 'Aa9!' + randomBytes(18).toString('hex');
const firstPass = testPassword(), nextPass = testPassword(), racePass = testPassword();
const base = '/api/v1';
const member = { name: 'Student Test', gender: 'male', department: 'CSE', session: '2023-24', college: 'Test College', upazila: 'Raozan', email: 'student@example.test', phone: '+1-202-555-0100', consent: true, website: '' };
const alumni = { name: 'Alumni Test', gender: 'female', department: 'EEE', session: '2014-15', profession: 'Engineer', country: 'Bangladesh', email: 'alumni@example.test', phone: '+1-202-555-0100', consent: true, website: '' };
test('real MongoDB API integration', { timeout: 180000 }, async t => {
  const temporary = await fs.mkdtemp(path.join(require('node:os').tmpdir(), 'forum-api-'));
  let mongo;
  try {
    const dbPath = path.join(temporary, 'mongo'); await fs.mkdir(dbPath);
    mongo = await MongoMemoryReplSet.create({ binary: { version: process.env.MONGOMS_VERSION || '7.0.24' }, replSet: { count: 1, storageEngine: 'wiredTiger' }, instanceOpts: [{ dbPath, args: ['--nounixsocket', '--setParameter', 'diagnosticDataCollectionEnabled=false'] }] });
    await mongoose.connect(mongo.getUri(), { dbName: 'csf_api_test' });
    for (const model of Object.values(models)) await model.init();
    const config = { nodeEnv: 'test', sessionSecret: randomBytes(48).toString('hex'), uploadDir: path.join(temporary, 'uploads'), disableRateLimit: true, publicBaseUrl: '' };
    const app = createApp(config), visitor = request.agent(app), admin = request.agent(app);
    const csrfResponse = await visitor.get(`${base}/auth/csrf`).expect(200);
    const visitorCsrf = csrfResponse.body.data.csrfToken;
    assert.match(csrfResponse.headers['set-cookie'][0], /HttpOnly/);
    await createAdmin({ username: 'test_admin', password: firstPass, name: 'Test Admin' });
    let adminCsrf = (await admin.get(`${base}/auth/csrf`)).body.data.csrfToken;
    let applicationId, imageName, committee1, committee2, eventId;
    const write = (agent, method, url, data, token) => agent[method](`${base}${url}`).set('X-CSRF-Token', token).send(data);
    await t.test('health, authorization, CSRF and errors', async () => {
      await visitor.get('/health/ready').expect(200); await visitor.get(`${base}/admin/members`).expect(401);
      await visitor.post(`${base}/auth/login`).send({ username: 'test_admin', password: firstPass }).expect(403);
      const invalid = await write(visitor, 'post', '/auth/login', { username: { $ne: null }, password: 'x' }, visitorCsrf).expect(422);
      assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
      await visitor.get(`${base}/no-such-route`).expect('Content-Type', /json/).expect(404);
      await visitor.get('/api/unknown').expect('Content-Type', /json/).expect(404);
    });
    await t.test('login rotates the session and returns no password or bearer token', async () => {
      const previous = adminCsrf;
      const result = await write(admin, 'post', '/auth/login', { username: 'test_admin', password: firstPass }, adminCsrf).expect(200);
      adminCsrf = result.body.data.csrfToken; assert.notEqual(adminCsrf, previous);
      assert.equal(result.body.data.admin.password, undefined); assert.equal(result.body.token, undefined);
      await admin.get(`${base}/auth/me`).expect(200); await write(admin, 'post', '/admin/members', {}, previous).expect(403);
    });
    await t.test('mongodb media survives a new app instance and preserves access checks', async () => {
      const { storeImage, publishImage, cleanupImages, removeImage } = require('../services/media');
      const { restorePhotos } = require('../scripts/restorePhotosToMongo');
      const photo = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#7FB59C' } }).png().toBuffer();
      const file = { buffer: photo, mimetype: 'image/png' };
      const mongoConfig = { ...config, mediaStorage: 'mongodb', uploadDir: path.join(temporary, 'unused') };
      const stored = await storeImage(file, { config: mongoConfig });
      const filename = stored.media.filename;
      await assert.rejects(fs.access(mongoConfig.uploadDir), { code: 'ENOENT' });
      assert.equal((await models.Media.findById(stored.media._id)).bytes, undefined);
      const freshApp = createApp(mongoConfig);
      await request(freshApp).get(`/uploads/${filename}`).expect(404);
      await request(freshApp).get(stored.url).expect(401);
      const adminAfterRestart = request.agent(freshApp);
      const token = (await adminAfterRestart.get(`${base}/auth/csrf`).expect(200)).body.data.csrfToken;
      await write(adminAfterRestart, 'post', '/auth/login', { username: 'test_admin', password: firstPass }, token).expect(200);
      const privatePhoto = await adminAfterRestart.get(stored.url).expect('Cache-Control', 'private, no-store').expect(200);
      await publishImage(stored.url);
      const publicPhoto = await request(createApp(mongoConfig)).get(`/uploads/${filename}`).expect(200);
      assert.deepEqual(publicPhoto.body, privatePhoto.body);
      await cleanupImages([`/uploads/${filename}`], mongoConfig);
      await request(freshApp).get(`/uploads/${filename}`).expect(404);

      const legacy = await storeImage(file, { config: { ...config, mediaStorage: 'disk' }, visibility: 'public' });
      const legacyFilename = legacy.media.filename;
      await request(freshApp).get(legacy.url).expect(404);
      assert.deepEqual(await restorePhotos(config.uploadDir), { ready: 1, copied: 0, existing: 0, missingOrInvalid: 0 });
      assert.deepEqual(await restorePhotos(config.uploadDir, { apply: true }), { ready: 1, copied: 1, existing: 0, missingOrInvalid: 0 });
      assert.deepEqual(await restorePhotos(config.uploadDir, { apply: true }), { ready: 0, copied: 0, existing: 1, missingOrInvalid: 0 });
      const migrated = await request(createApp(mongoConfig)).get(legacy.url).expect(200);
      assert.deepEqual(migrated.body, await fs.readFile(path.join(config.uploadDir, legacyFilename)));
      await removeImage(legacy.media, { ...config, mediaStorage: 'disk' });
    });
    await t.test('membership and uploaded photo stay private until transactional approval', async () => {
      const image = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#7FB59C' } }).png().toBuffer();
      let submission = visitor.post(`${base}/members/applications`).set('X-CSRF-Token', visitorCsrf);
      for (const [key, value] of Object.entries(member)) submission = submission.field(key, String(value));
      const response = await submission.attach('image', image, { filename: 'photo.png', contentType: 'image/png' }).expect(201);
      applicationId = response.body.data.id; assert.equal(response.body.data.email, undefined);
      assert.equal((await visitor.get(`${base}/members`)).body.meta.total, 0);
      const pending = await admin.get(`${base}/admin/member-applications/${applicationId}`).expect(200);
      imageName = pending.body.data.image.split('/').at(-1);
      await visitor.get(`/uploads/${imageName}`).expect(404); await visitor.get(`${base}/admin/media/${imageName}`).expect(401);
      await admin.get(`${base}/admin/media/${imageName}`).expect('Content-Type', /image\/webp/).expect(200);
      await write(admin, 'patch', `/admin/member-applications/${applicationId}/review`, { status: 'approved', reviewNote: 'Verified student' }, adminCsrf).expect(200);
      const list = (await visitor.get(`${base}/members`).expect(200)).body.data;
      assert.equal(list.length, 1); assert.equal(list[0].email, undefined); assert.equal(list[0].phone, undefined); assert.match(list[0].image, /^\/uploads\//);
      await visitor.get(`/uploads/${imageName}`).expect(200);
      const approved = await models.MemberApplication.findById(applicationId).lean(); assert.ok(approved.reviewedBy); assert.ok(approved.reviewedAt); assert.ok(approved.memberId);
    });
    await t.test('duplicate applications and repeated review do not create duplicate members', async () => {
      await write(visitor, 'post', '/members/applications', member, visitorCsrf).expect(409);
      await write(admin, 'patch', `/admin/member-applications/${applicationId}/review`, { status: 'approved' }, adminCsrf).expect(200);
      assert.equal(await models.Member.countDocuments({ email: member.email }), 1);
      await write(admin, 'patch', `/admin/member-applications/${applicationId}/review`, { status: 'rejected' }, adminCsrf).expect(409);
    });
    await t.test('only approved alumni appear publicly; contact visibility is explicit', async () => {
      const response = await write(visitor, 'post', '/alumni/submissions', { ...alumni, showEmail: true, showPhone: false }, visitorCsrf).expect(201);
      const id = response.body.data.id;
      assert.equal((await visitor.get(`${base}/alumni`)).body.meta.total, 0); await visitor.get(`${base}/alumni/${id}`).expect(404);
      await write(admin, 'patch', `/admin/alumni/${id}/review`, { status: 'approved' }, adminCsrf).expect(200);
      const approved = (await visitor.get(`${base}/alumni`)).body.data[0]; assert.equal(approved.email, alumni.email); assert.equal(approved.phone, undefined); assert.equal(approved.reviewNote, undefined);
      const rejected = await write(visitor, 'post', '/alumni/submissions', { ...alumni, email: 'rejected@example.test' }, visitorCsrf).expect(201);
      await write(admin, 'patch', `/admin/alumni/${rejected.body.data.id}/review`, { status: 'rejected' }, adminCsrf).expect(200);
      assert.equal((await visitor.get(`${base}/alumni`)).body.meta.total, 1);
    });
    await t.test('unsafe upload content, missing consent and privilege fields are rejected', async () => {
      let invalid = visitor.post(`${base}/members/applications`).set('X-CSRF-Token', visitorCsrf);
      for (const [key, value] of Object.entries({ ...member, email: 'invalid-image@example.test' })) invalid = invalid.field(key, String(value));
      await invalid.attach('image', Buffer.from('<svg onload="alert(1)"></svg>'), { filename: 'evil.png', contentType: 'image/png' }).expect(422);
      await write(visitor, 'post', '/members/applications', { ...member, email: 'no-consent@example.test', consent: false }, visitorCsrf).expect(422);
      await write(visitor, 'post', '/members/applications', { ...member, email: 'injected@example.test', status: 'approved' }, visitorCsrf).expect(422);
      await write(visitor, 'post', '/alumni/submissions', { ...alumni, email: 'bot@example.test', website: 'spam' }, visitorCsrf).expect(422);
    });
    await t.test('member CRUD, server filters, pagination and scalar query checks', async () => {
      const created = await write(admin, 'post', '/admin/members', { name: 'Second Student', department: 'EEE', session: '2022-23', college: 'Test College', upazila: 'Patiya', active: true }, adminCsrf).expect(201);
      const id = created.body.data.id;
      const list = (await visitor.get(`${base}/members?department=EEE&limit=1&page=1`).expect(200)).body;
      assert.equal(list.meta.total, 1); assert.ok(list.meta.filters.departments.includes('CSE'));
      await visitor.get(`${base}/members?limit=1000`).expect(400); await visitor.get(`${base}/members?department[$ne]=x`).expect(400);
      assert.equal((await visitor.get(`${base}/members?search=.*`)).body.meta.total, 0);
      await write(admin, 'patch', `/admin/members/${id}`, { active: false }, adminCsrf).expect(200);
      assert.equal((await visitor.get(`${base}/members?department=EEE`)).body.meta.total, 0);
      await write(admin, 'delete', `/admin/members/${id}`, {}, adminCsrf).expect(200);
    });
    await t.test('committee snapshots, legacy IDs, single current pointer and optimistic editing', async () => {
      committee1 = (await write(admin, 'post', '/admin/committees', { number: 11, name: 'Wrong heading', term: '2026-2027', legacyId: 1, members: [{ name: 'President Test', position: 'President', department: 'CSE', session: '2022-23' }] }, adminCsrf).expect(201)).body.data;
      committee2 = (await write(admin, 'post', '/admin/committees', { number: 10, term: '2025-2026', legacyId: 2 }, adminCsrf).expect(201)).body.data;
      assert.equal(committee1.name, '11th Executive Committee'); assert.ok(committee1.members[0].id);
      await write(admin, 'patch', `/admin/committees/${committee1.id}`, { description: 'First edit', expectedVersion: committee1.version }, adminCsrf).expect(200);
      await write(admin, 'patch', `/admin/committees/${committee1.id}`, { description: 'Stale edit', expectedVersion: committee1.version }, adminCsrf).expect(409);
      const results = await Promise.all([write(admin, 'patch', `/admin/committees/${committee1.id}/make-current`, {}, adminCsrf), write(admin, 'patch', `/admin/committees/${committee2.id}/make-current`, {}, adminCsrf)]);
      assert.ok(results.every(result => result.status === 200));
      assert.equal((await visitor.get(`${base}/committees`)).body.data.filter(record => record.current).length, 1);
      const current = (await visitor.get(`${base}/committees/current`)).body.data;
      await write(admin, 'delete', `/admin/committees/${current.id}`, {}, adminCsrf).expect(409);
      assert.equal((await visitor.get(`${base}/committees/1`)).body.data.id, committee1.id);
    });
    await t.test('committee content includes all types by default, hides drafts and preserves history', async () => {
      for (const type of ['event', 'notice', 'activity']) {
        const created = await write(admin, 'post', '/admin/events-notices', { committeeId: committee1.id, type, title: `Content ${type}`, description: 'A tested item', date: '2099-01-01', published: true }, adminCsrf).expect(201);
        if (type === 'event') eventId = created.body.data.id;
      }
      await write(admin, 'post', '/admin/events-notices', { committeeId: committee1.id, type: 'event', title: 'Draft hidden', description: 'Private draft', date: '2099-01-01', published: false }, adminCsrf).expect(201);
      const all = (await visitor.get(`${base}/events-notices?committee=1`).expect(200)).body;
      assert.equal(all.meta.total, 3); assert.deepEqual(new Set(all.data.map(item => item.type)), new Set(['event', 'notice', 'activity']));
      const upcoming = (await visitor.get(`${base}/events-notices?committeeId=${committee1.id}&status=upcoming`).expect(200)).body.data;
      assert.equal(upcoming.length, 1); assert.equal(upcoming[0].status, 'upcoming'); assert.equal(all.meta.counts.notices, 1);
      assert.equal(all.data.find(item => item.type === 'notice').status, null);
      await write(admin, 'delete', `/admin/committees/${committee1.id}`, {}, adminCsrf).expect(409);
    });
    await t.test('set-current versus archive/delete races preserve a valid current pointer', async () => {
      for (const operation of ['patch', 'delete']) {
        const created = (await write(admin, 'post', '/admin/committees', { number: operation === 'patch' ? 12 : 13, term: '2027-2028' }, adminCsrf).expect(201)).body.data;
        await Promise.all([write(admin, 'patch', `/admin/committees/${created.id}/make-current`, {}, adminCsrf), write(admin, operation, `/admin/committees/${created.id}`, operation === 'patch' ? { active: false } : {}, adminCsrf)]);
        const current = (await visitor.get(`${base}/committees/current`)).body.data;
        assert.ok(current); assert.equal(current.active, true); assert.ok(await models.Committee.exists({ _id: current.id }));
      }
    });
    await t.test('reference creation versus committee deletion cannot create an orphan', async () => {
      const created = (await write(admin, 'post', '/admin/committees', { number: 14, term: '2028-2029' }, adminCsrf).expect(201)).body.data;
      const results = await Promise.all([write(admin, 'post', '/admin/events-notices', { committeeId: created.id, type: 'event', title: 'Race event', description: 'Concurrent creation', date: '2099-01-01', published: true }, adminCsrf), write(admin, 'delete', `/admin/committees/${created.id}`, {}, adminCsrf)]);
      assert.ok(results.some(response => response.status < 300));
      const exists = await models.Committee.exists({ _id: created.id }); const event = await models.EventNoticeActivity.exists({ committeeId: created.id });
      assert.ok(exists || !event);
    });
    await t.test('contact inbox is private and read state persists', async () => {
      const response = await write(visitor, 'post', '/contact', { name: 'Contact Test', email: 'contact@example.test', subject: 'Question', message: 'Please contact me.', consent: true, website: '' }, visitorCsrf).expect(201);
      const id = response.body.data.id;
      await visitor.get(`${base}/contact`).expect(404); await visitor.get(`${base}/admin/contact`).expect(401);
      assert.equal((await admin.get(`${base}/admin/contact?isRead=false`)).body.meta.total, 1);
      await write(admin, 'patch', `/admin/contact/${id}/read`, { isRead: true }, adminCsrf).expect(200);
      assert.equal((await admin.get(`${base}/admin/contact?isRead=false`)).body.meta.total, 0);
    });
    await t.test('other resources support CRUD and home/dashboard use database data', async () => {
      for (const [resource, payload] of [
        ['advisors', { name: 'Dr Test', designation: 'Professor', active: true }], ['sponsors', { personName: 'Sponsor Test', companyName: 'Test Company', active: true }],
        ['hero-slides', { name: 'Campus', image: '/images/sust-campus.jpg', active: true }], ['gallery', { title: 'Test gallery', date: '2026-10-01', image: `/uploads/${imageName}`, committeeId: committee1.id, category: 'Events', active: true }],
      ]) {
        const response = await write(admin, 'post', `/admin/${resource}`, payload, adminCsrf).expect(201);
        await visitor.get(`${base}/${resource}/${response.body.data.id}`).expect(200);
      }
      const home = (await visitor.get(`${base}/home-summary`).expect(200)).body.data;
      assert.equal(home.stats.members, 1); assert.ok(home.eventsNotices.some(item => item.id === eventId));
      assert.equal((await admin.get(`${base}/admin/dashboard`)).body.data.counts.unreadContacts, 0);
    });
    await t.test('home gives featured upcoming events priority without losing notices or activities', async () => {
      for (let index = 0; index < 5; index++) await write(admin, 'post', '/admin/events-notices', { committeeId: committee1.id, type: 'event', title: `Upcoming ${index}`, description: 'Future program', date: '2098-01-01', published: true }, adminCsrf).expect(201);
      const featured = (await write(admin, 'post', '/admin/events-notices', { committeeId: committee1.id, type: 'event', title: 'Featured future program', description: 'Featured program', date: '2099-12-31', published: true, featured: true }, adminCsrf).expect(201)).body.data;
      const home = (await visitor.get(`${base}/home-summary`)).body.data;
      assert.equal(home.eventsNotices.filter(item => item.type === 'event')[0].id, featured.id);
      assert.ok(home.eventsNotices.some(item => item.type === 'notice')); assert.ok(home.eventsNotices.some(item => item.type === 'activity'));
    });
    await t.test('media ownership, shared-image retention and orphan deletion', async () => {
      await write(visitor, 'post', '/alumni/submissions', { ...alumni, email: 'image-theft@example.test', image: `/api/v1/admin/media/${imageName}` }, visitorCsrf).expect(422);
      await write(admin, 'delete', `/admin/member-applications/${applicationId}`, {}, adminCsrf).expect(200);
      await visitor.get(`/uploads/${imageName}`).expect(200); // The approved Member and gallery still reference it.
      const image = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#fff' } }).png().toBuffer();
      let submission = visitor.post(`${base}/members/applications`).set('X-CSRF-Token', visitorCsrf);
      for (const [key, value] of Object.entries({ ...member, email: 'deleted-pending@example.test' })) submission = submission.field(key, String(value));
      const created = (await submission.attach('image', image, { filename: 'photo.png', contentType: 'image/png' }).expect(201)).body.data;
      const pending = (await admin.get(`${base}/admin/member-applications/${created.id}`)).body.data;
      const filename = pending.image.split('/').at(-1);
      await write(admin, 'delete', `/admin/member-applications/${created.id}`, {}, adminCsrf).expect(200);
      await admin.get(`${base}/admin/media/${filename}`).expect(404);
      assert.equal(await models.Media.exists({ filename }), null);
      await assert.rejects(fs.access(path.join(config.uploadDir, filename)));
    });
    await t.test('image replacement revokes an unshared old uploaded image', async () => {
      const image = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#fff' } }).png().toBuffer();
      const uploaded = (await admin.post(`${base}/admin/uploads`).set('X-CSRF-Token', adminCsrf).attach('image', image, { filename: 'photo.png', contentType: 'image/png' }).expect(201)).body.data;
      const advisor = (await write(admin, 'post', '/admin/advisors', { name: 'Photo Advisor', designation: 'Mentor', image: uploaded.url }, adminCsrf).expect(201)).body.data;
      await visitor.get(uploaded.url).expect(200);
      await write(admin, 'patch', `/admin/advisors/${advisor.id}`, { image: '' }, adminCsrf).expect(200);
      await visitor.get(uploaded.url).expect(404);
    });
    await t.test('a name-only committee edit cannot replace its ordinal heading', async () => {
      const changed = await write(admin, 'patch', `/admin/committees/${committee1.id}`, { name: '2026-2027' }, adminCsrf).expect(200);
      assert.equal(changed.body.data.name, '11th Executive Committee');
    });
    await t.test('disabling an admin invalidates existing sessions immediately', async () => {
      await models.Admin.updateOne({ username: 'test_admin' }, { $set: { active: false } }); await admin.get(`${base}/admin/dashboard`).expect(401);
      await models.Admin.updateOne({ username: 'test_admin' }, { $set: { active: true } });
    });
    await t.test('password changes revoke sessions; logout destroys the new session', async () => {
      await write(admin, 'patch', '/auth/password', { currentPassword: firstPass, newPassword: nextPass }, adminCsrf).expect(200);
      await admin.get(`${base}/auth/me`).expect(401); adminCsrf = (await admin.get(`${base}/auth/csrf`)).body.data.csrfToken;
      await write(admin, 'post', '/auth/login', { username: 'test_admin', password: firstPass }, adminCsrf).expect(401);
      const result = await write(admin, 'post', '/auth/login', { username: 'test_admin', password: nextPass }, adminCsrf).expect(200);
      await write(admin, 'post', '/auth/logout', {}, result.body.data.csrfToken).expect(200); await admin.get(`${base}/auth/me`).expect(401);
    });
    await t.test('credential versions reject delayed old-password sessions and concurrent password overwrites', async () => {
      const account = await createAdmin({ username: 'race_admin', password: racePass });
      const racer = request.agent(app);
      let token = (await racer.get(`${base}/auth/csrf`)).body.data.csrfToken;
      const login = await write(racer, 'post', '/auth/login', { username: 'race_admin', password: racePass }, token).expect(200);
      token = login.body.data.csrfToken;
      const passwords = [testPassword(), testPassword()];
      const responses = await Promise.all(passwords.map(newPassword => write(racer, 'patch', '/auth/password', { currentPassword: racePass, newPassword }, token)));
      assert.equal(responses.filter(response => response.status === 200).length, 1);
      assert.ok(responses.every(response => [200, 401, 409].includes(response.status)));
      const winner = passwords[responses.findIndex(response => response.status === 200)];
      const accountNow = await models.Admin.findById(account.id).lean(); assert.equal(accountNow.authVersion, 1);
      // Model the exact late-login result: an old verified hash issues a session after revocation has already completed.
      const { randomBytes } = require('node:crypto');
      const { digest, COOKIE_NAME } = require('../middleware/session');
      const lateToken = randomBytes(32).toString('hex');
      await models.Session.create({ tokenHash: digest(lateToken, config), csrfToken: randomBytes(32).toString('hex'), adminId: account.id, authVersion: 0, expiresAt: new Date(Date.now() + 60000) });
      await request(app).get(`${base}/admin/dashboard`).set('Cookie', `${COOKIE_NAME}=${lateToken}`).expect(401);
      token = (await racer.get(`${base}/auth/csrf`)).body.data.csrfToken;
      await write(racer, 'post', '/auth/login', { username: 'race_admin', password: winner }, token).expect(200);
      await racer.get(`${base}/admin/dashboard`).expect(200);
    });
    await t.test('legacy migration is opt-in, idempotent and preserves data without inventing consent', async () => {
      const { migrateLegacy } = require('../scripts/migrateLegacy');
      const inserted = await models.Member.collection.insertOne({ name: 'Legacy Student', gender: 'Male', department: 'CSE', session: '2022–23', college: 'College', upazila: 'Raozan', email: 'Legacy@Example.test' });
      const dry = await migrateLegacy(); assert.equal(dry.mode, 'dry-run'); assert.equal(dry.counts.members, 1);
      assert.equal((await models.Member.collection.findOne({ _id: inserted.insertedId })).active, undefined);
      await migrateLegacy({ apply: true });
      const migrated = await models.Member.collection.findOne({ _id: inserted.insertedId });
      assert.equal(migrated.active, true); assert.equal(migrated.gender, 'male'); assert.equal(migrated.session, '2022-23'); assert.equal(migrated.showEmail, false); assert.equal(migrated.consentAt, undefined);
      assert.equal((await migrateLegacy()).counts.members, 0);
    });
    await t.test('untrusted origins and brute-force login attempts are blocked', async () => {
      await visitor.get(`${base}/members`).set('Origin', 'https://untrusted.example').expect(403);
      const limited = request.agent(createApp({ ...config, disableRateLimit: false })), token = (await limited.get(`${base}/auth/csrf`)).body.data.csrfToken;
      for (let i = 0; i < 10; i++) await write(limited, 'post', '/auth/login', { username: 'nobody', password: 'incorrect' }, token).expect(401);
      const throttled = await write(limited, 'post', '/auth/login', { username: 'nobody', password: 'incorrect' }, token).expect(429);
      assert.equal(throttled.body.error.code, 'RATE_LIMITED'); assert.ok(throttled.headers['retry-after']);
    });
  } finally {
    await mongoose.disconnect(); if (mongo) await mongo.stop(); await fs.rm(temporary, { recursive: true, force: true });
  }
});
