const test = require('node:test');
const assert = require('node:assert/strict');
const { validate, pagination, validDate, validatePassword, escapeRegex } = require('../lib/validation');
const { eventStatus, todayDhaka, statusCondition } = require('../services/resources');
const { signature } = require('../services/media');
const member = { name: 'Test Student', gender: 'Male', department: 'CSE', session: '2023–24', college: 'Test College', upazila: 'Raozan' };
test('normalize sessions and gender; reject mass assignment and NoSQL input', () => {
  assert.equal(validate('members', member).session, '2023-24');
  assert.equal(validate('members', member).gender, 'male');
  assert.throws(() => validate('members', { ...member, status: 'approved' }), error => error.status === 422);
  assert.throws(() => validate('members', { ...member, name: { $ne: null } }), error => error.status === 422);
});
test('URLs reject unsafe schemes and traversal', () => {
  for (const image of ['javascript:alert(1)', '//evil.example/picture', 'data:text/html,x', '/uploads/../../secret']) assert.throws(() => validate('members', { ...member, image }));
  assert.equal(validate('members', { ...member, image: '/uploads/example.webp' }).image, '/uploads/example.webp');
});
test('calendar validation rejects impossible dates', () => {
  assert.equal(validDate('2026-02-31'), false); assert.equal(validDate('2024-02-29'), true); assert.equal(validDate('2026-02-29'), false);
});
test('event status uses Dhaka time and never classifies notices or activities', () => {
  const now = new Date('2026-10-17T19:00:00Z');
  assert.equal(todayDhaka(now), '2026-10-18');
  assert.equal(eventStatus({ type: 'event', date: '2026-10-17' }, now), 'past');
  assert.equal(eventStatus({ type: 'event', date: '2026-10-18' }, now), 'upcoming');
  assert.equal(eventStatus({ type: 'event', date: '2026-10-18', time: '00:30' }, now), 'past');
  assert.equal(eventStatus({ type: 'notice', date: '2020-01-01' }, now), undefined);
  assert.equal(eventStatus({ type: 'activity', date: '2020-01-01' }, now), undefined);
  const afterStart = new Date('2026-10-17T19:00:01Z');
  assert.equal(eventStatus({ type: 'event', date: '2026-10-18', time: '01:00' }, afterStart), 'past');
  assert.equal(statusCondition('past', afterStart).$or[1].time.$lte, '01:00');
});
test('pagination is bounded and searches escape regular expression syntax', () => {
  assert.deepEqual(pagination({}), { page: 1, limit: 12 });
  assert.throws(() => pagination({ limit: '100000' })); assert.throws(() => pagination({ page: '0' })); assert.throws(() => pagination({ page: { $ne: 1 } }));
  assert.equal(new RegExp(escapeRegex('A.*')).test('Abc'), false);
});
test('password policy checks length and bcrypt byte bound', () => {
  assert.throws(() => validatePassword('Short1')); assert.throws(() => validatePassword('A1' + 'é'.repeat(40)));
  assert.doesNotThrow(() => validatePassword('Aa1!' + require('node:crypto').randomBytes(12).toString('hex')));
});
test('image signature check rejects SVG and spoofed MIME content', () => {
  assert.equal(signature(Buffer.from('<svg onload="alert(1)"></svg>')), null);
  assert.equal(signature(Buffer.from([255,216,255,0])), 'jpeg'); assert.equal(signature(Buffer.from('not an image')), null);
});
