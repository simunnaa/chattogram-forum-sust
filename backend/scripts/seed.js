require('dotenv').config({ quiet: true });
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const models = require('../models');
const { schemas, validate } = require('../lib/validation');
const { resources } = require('../services/resources');
async function source(name) {
  const mod = await import(pathToFileURL(path.join(__dirname, '../../frontend/src/data', `${name}.js`)).href);
  return Array.isArray(mod.default) ? mod.default : Object.values(mod).find(Array.isArray);
}
function clock(value) {
  if (!value) return '';
  if (/^\d{2}:\d{2}$/.test(value)) return value;
  const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  return match ? `${String(Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0)).padStart(2, '0')}:${match[2]}` : '';
}
function selectFields(resource, raw) {
  return Object.fromEntries(Object.keys(schemas[resource]).filter(key => raw[key] !== undefined).map(key => [key, raw[key]]));
}
async function seedDemo({ allow = false } = {}) {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo data cannot be seeded in production.');
  if (!allow && process.env.ALLOW_DEMO_SEED !== 'true') throw new Error('Set ALLOW_DEMO_SEED=true only for a development database, then run the seed command.');
  const counts = {};
  const committeeIds = {};
  const originals = await source('committees');
  for (const raw of originals) {
    const members = raw.members.map((member, index) => validate('committeeMember', { ...selectFields('committeeMember', member), order: index, showEmail: false, showPhone: false }));
    const data = validate('committees', { number: raw.number, name: raw.name, term: raw.term.replace(/[–—]/g, '-'), legacyId: raw.id, members, active: true });
    const record = await models.Committee.findOneAndUpdate({ number: data.number }, { $setOnInsert: { ...data, isDemo: true } }, { upsert: true, returnDocument: 'after', runValidators: true });
    committeeIds[raw.id] = record._id;
  }
  const current = originals.find(record => record.current);
  if (current) await models.SiteSettings.findOneAndUpdate({ _id: 'site' }, { $setOnInsert: { currentCommitteeId: committeeIds[current.id] } }, { upsert: true });
  counts.committees = originals.length;
  const mapping = { members: 'members', advisors: 'advisors', 'events-notices': 'eventsNotices', alumni: 'alumni', gallery: 'gallery', sponsors: 'sponsors', 'hero-slides': 'heroSlides' };
  for (const [resource, sourceName] of Object.entries(mapping)) {
    const records = await source(sourceName);
    for (const [index, raw] of records.entries()) {
      const input = selectFields(resource, raw);
      if (input.committeeId) input.committeeId = String(committeeIds[raw.committeeId]);
      if (input.time) input.time = clock(input.time);
      if (resource === 'events-notices') input.published = true;
      if (schemas[resource].active) input.active = raw.active !== false;
      if (schemas[resource].order) input.order = raw.order ?? index;
      if (schemas[resource].showEmail) input.showEmail = false;
      if (schemas[resource].showPhone) input.showPhone = false;
      const data = validate(resource, input);
      const extra = resource === 'alumni' ? { status: raw.status || 'approved', submittedAt: raw.submittedAt ? new Date(raw.submittedAt) : new Date(), reviewedAt: raw.reviewedAt ? new Date(raw.reviewedAt) : null } : {};
      const key = ['members', 'alumni'].includes(resource) ? { email: data.email } : { legacyId: raw.id };
      await resources[resource].model.updateOne(key, { $setOnInsert: { ...data, ...extra, legacyId: raw.id, isDemo: true } }, { upsert: true, runValidators: true });
    }
    counts[resource] = records.length;
  }
  return { demo: true, source: 'Fictional demo data', counts };
}
if (require.main === module) {
  (async () => { await connectDB(); const result = await seedDemo(); console.log(JSON.stringify(result, null, 2)); })().catch(error => { console.error(`Seed failed: ${error.message}`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
}
module.exports = { seedDemo };
