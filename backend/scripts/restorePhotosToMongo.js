const fs = require('node:fs/promises');
const path = require('node:path');
const mongoose = require('mongoose');
const sharp = require('sharp');
const connectDB = require('../config/db');
const { Media } = require('../models');
const { MAX_MEDIA_BYTES, signature } = require('../services/media');

async function restorePhotos(directory, { apply = false } = {}) {
  const counts = { ready: 0, copied: 0, existing: 0, missingOrInvalid: 0 };
  const safeFilename = /^[0-9a-f-]{36}\.webp$/;
  const files = new Set(await fs.readdir(directory));
  for await (const media of Media.find({}).select('filename size +bytes').cursor()) {
    if (media.bytes?.length) {
      counts.existing++;
      continue;
    }
    const { filename, size } = media;
    if (!safeFilename.test(filename) || !files.has(filename)) {
      counts.missingOrInvalid++;
      continue;
    }
    const filepath = path.join(directory, filename);
    const info = await fs.lstat(filepath);
    if (!info.isFile() || info.size <= 0 || info.size > MAX_MEDIA_BYTES || info.size !== size) {
      counts.missingOrInvalid++;
      continue;
    }
    const bytes = await fs.readFile(filepath);
    try {
      if (signature(bytes) !== 'webp' || (await sharp(bytes, { limitInputPixels: 25000000 }).metadata()).format !== 'webp') {
        counts.missingOrInvalid++;
        continue;
      }
    } catch {
      counts.missingOrInvalid++;
      continue;
    }
    counts.ready++;
    if (apply) {
      const result = await Media.updateOne({ _id: media._id, bytes: { $exists: false } }, { $set: { bytes } }, { timestamps: false });
      counts.copied += result.modifiedCount;
    }
  }
  return counts;
}

async function main() {
  const [, , directory, ...flags] = process.argv;
  if (!directory || flags.some(flag => flag !== '--apply')) throw new Error('Usage: node backend/scripts/restorePhotosToMongo.js PATH_TO_UPLOADS [--apply]');
  let target;
  try { target = new URL(process.env.MONGO_URI); } catch { throw new Error('Set the private production Atlas MONGO_URI first.'); }
  if (target.protocol !== 'mongodb+srv:' || !target.hostname.endsWith('.mongodb.net') ||
      target.pathname !== '/forum_public_deployment' || target.searchParams.has('dbName')) {
    throw new Error('Photo restore requires the Atlas database forum_public_deployment.');
  }
  await connectDB(process.env.MONGO_URI);
  const apply = flags.includes('--apply');
  const counts = await restorePhotos(directory, { apply });
  console.log(JSON.stringify({ mode: apply ? 'applied' : 'preview', ...counts }, null, 2));
  if (counts.missingOrInvalid) process.exitCode = 1;
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/g, '[database URL]'));
    process.exitCode = 1;
  }).finally(() => mongoose.disconnect());
}
module.exports = { restorePhotos };
