require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Admin, Member, Alumni } = require('../models');
async function duplicates(model, field) {
  const result = await model.collection.aggregate([
    { $match: { [field]: { $type: 'string', $ne: '' } } },
    { $group: { _id: { $toLower: { $trim: { input: `$${field}` } } }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } }, { $count: 'groups' },
  ]).toArray();
  return result[0]?.groups || 0;
}
async function migrateLegacy({ apply = false } = {}) {
  const collisions = { adminUsernames: await duplicates(Admin, 'username'), memberEmails: await duplicates(Member, 'email'), alumniEmails: await duplicates(Alumni, 'email') };
  if (Object.values(collisions).some(Boolean)) {
    if (apply) throw new Error('Duplicate normalized usernames/emails exist. Reconcile them in a backed-up database before applying this migration.');
    return { mode: 'dry-run', blocked: true, duplicateGroups: collisions };
  }
  const counts = { admins: 0, members: 0, alumni: 0 };
  for (const [key, model] of [['admins', Admin], ['members', Member], ['alumni', Alumni]]) {
    for await (const record of model.collection.find({})) {
      const set = {}, unset = {};
      if (record.active === undefined) set.active = true;
      if (key === 'admins') {
        if (record.role === undefined) set.role = 'admin';
        if (record.authVersion === undefined) set.authVersion = 0;
        if (typeof record.username === 'string' && record.username !== record.username.trim().toLowerCase()) set.username = record.username.trim().toLowerCase();
      } else {
        if (record.showEmail === undefined) set.showEmail = false;
        if (record.showPhone === undefined) set.showPhone = false;
        if (typeof record.gender === 'string' && record.gender !== record.gender.toLowerCase()) set.gender = record.gender.toLowerCase();
        if (typeof record.session === 'string' && /[–—]/.test(record.session)) set.session = record.session.replace(/[–—]/g, '-');
        if (typeof record.email === 'string') {
          const normalized = record.email.trim().toLowerCase();
          if (!normalized && key === 'members') unset.email = '';
          else if (record.email !== normalized) set.email = normalized;
        }
      }
      if (!Object.keys(set).length && !Object.keys(unset).length) continue;
      counts[key]++;
      if (apply) await model.collection.updateOne({ _id: record._id }, { ...(Object.keys(set).length ? { $set: set } : {}), ...(Object.keys(unset).length ? { $unset: unset } : {}) });
    }
  }
  // Existing consent/review provenance is intentionally not invented. Previously public email/phone becomes private by default.
  return { mode: apply ? 'applied' : 'dry-run', counts, duplicateGroups: collisions, consentHistory: 'Preserved; no consent or reviewer records fabricated.' };
}
if (require.main === module) (async () => {
  await connectDB();
  console.log(JSON.stringify(await migrateLegacy({ apply: process.argv.includes('--apply') }), null, 2));
})().catch(error => { console.error(`Migration failed: ${error.message}`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
module.exports = { migrateLegacy };
