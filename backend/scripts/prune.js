require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { ContactMessage, Alumni, MemberApplication, Media } = require('../models');
const { getConfig } = require('../config/environment');
const { cleanupImages, hasImageReference } = require('../services/media');
function cutoff(value, fallback) {
  const days = Number(value || fallback);
  if (!Number.isInteger(days) || days < 1) throw new Error('Retention must be a positive whole number of days.');
  return new Date(Date.now() - days * 86400000);
}
async function prune({ apply = false } = {}) {
  const config = getConfig();
  const contactFilter = { createdAt: { $lt: cutoff(process.env.CONTACT_RETENTION_DAYS, 365) } };
  const rejectedFilter = { status: 'rejected', reviewedAt: { $lt: cutoff(process.env.REJECTED_RETENTION_DAYS, 90) } };
  const counts = { contact: await ContactMessage.countDocuments(contactFilter), alumni: await Alumni.countDocuments(rejectedFilter), memberApplications: await MemberApplication.countDocuments(rejectedFilter), orphanImages: 0 };
  const images = [];
  if (apply) {
    for (const model of [Alumni, MemberApplication]) {
      const records = await model.find(rejectedFilter).select('image').lean();
      images.push(...records.map(record => record.image).filter(Boolean));
      await model.deleteMany(rejectedFilter);
    }
    await ContactMessage.deleteMany(contactFilter);
  }
  // A 24-hour grace period allows administrators to finish editing an uploaded image.
  for await (const media of Media.find({ createdAt: { $lt: cutoff(1, 1) } }).cursor()) {
    if (!await hasImageReference(media.filename)) { counts.orphanImages++; images.push(`/uploads/${media.filename}`); }
  }
  if (apply) await cleanupImages(images, config);
  return { mode: apply ? 'applied' : 'dry-run', counts };
}
if (require.main === module) (async () => { await connectDB(); console.log(JSON.stringify(await prune({ apply: process.argv.includes('--apply') }), null, 2)); })().catch(error => { console.error(`Retention command failed: ${error.name}`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
module.exports = { prune };
