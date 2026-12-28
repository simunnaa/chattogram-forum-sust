const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');
const sharp = require('sharp');
const models = require('../models');
const { Media } = models;
const mongoose = require('mongoose');
const { fail, ok } = require('../lib/errors');
const filenamePattern = /^[0-9a-f-]{36}\.webp$/;
// Keep inline binary data comfortably below the 16 MiB BSON document limit.
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
function uploader(config) {
  return multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxImageMB * 1024 * 1024, files: 1, fields: 50, fieldSize: 25000 }, fileFilter(_req, file, cb) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(Object.assign(new Error('Upload a JPEG, PNG or WebP image.'), { status: 422, code: 'INVALID_IMAGE' }));
    cb(null, true);
  } }).single('image');
}
function signature(buffer) {
  if (buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return 'jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
async function storeImage(file, { config, visibility = 'private', ownerId } = {}) {
  if (!file) return null;
  const expected = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' }[file.mimetype];
  if (!expected || signature(file.buffer) !== expected) fail(422, 'INVALID_IMAGE', 'The image content does not match its file type.');
  let result;
  try {
    const image = sharp(file.buffer, { limitInputPixels: 25000000, animated: false, failOn: 'warning' });
    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height || metadata.width < 32 || metadata.height < 32 || metadata.width > 12000 || metadata.height > 12000 || (metadata.pages || 1) > 1 || metadata.format !== expected) fail(422, 'INVALID_IMAGE', 'Choose a still image between 32 and 12,000 pixels on each side, up to 25 megapixels.');
    result = await image.rotate().resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
  } catch (error) {
    if (error.status) throw error;
    fail(422, 'INVALID_IMAGE', 'This image could not be decoded safely. Choose a valid JPEG, PNG or WebP image.');
  }
  const filename = `${randomUUID()}.webp`;
  const mediaData = { filename, visibility, ownerId, contentType: 'image/webp', size: result.data.length, width: result.info.width, height: result.info.height };
  const url = visibility === 'public' ? `/uploads/${filename}` : `/api/v1/admin/media/${filename}`;
  if (config.mediaStorage === 'mongodb') {
    if (result.data.length > MAX_MEDIA_BYTES) fail(422, 'INVALID_IMAGE', 'The converted image is too large to store.');
    const media = await Media.create({ ...mediaData, bytes: result.data });
    return { media, url };
  }

  await fs.mkdir(config.uploadDir, { recursive: true });
  const filepath = path.join(config.uploadDir, filename);
  await fs.writeFile(filepath, result.data, { flag: 'wx', mode: 0o600 });
  try {
    const media = await Media.create(mediaData);
    return { media, url };
  } catch (error) { await fs.unlink(filepath).catch(() => {}); throw error; }
}
async function removeImage(media, config) {
  if (!media) return;
  await Media.deleteOne({ _id: media._id });
  if (config.mediaStorage === 'disk') await fs.unlink(path.join(config.uploadDir, media.filename)).catch(() => {});
}
async function publishImage(url, session) {
  if (!url || !url.startsWith('/api/v1/admin/media/')) return url;
  const filename = url.split('/').at(-1);
  const media = await Media.findOneAndUpdate({ filename }, { $set: { visibility: 'public' } }, { session, returnDocument: 'after' });
  if (!media) fail(422, 'IMAGE_MISSING', 'The application image is unavailable. Edit the application before approving.');
  return `/uploads/${filename}`;
}
function serveMedia({ config, privateAccess = false }) {
  return async (req, res) => {
    const filename = req.params.filename;
    if (!filenamePattern.test(filename)) fail(404, 'NOT_FOUND', 'Image not found.');
    const media = await Media.findOne({ filename, ...(privateAccess ? {} : { visibility: 'public' }) }).select('+bytes');
    if (!media || (!media.bytes?.length && config.mediaStorage === 'mongodb')) fail(404, 'NOT_FOUND', 'Image not found.');
    res.set({ 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': privateAccess ? 'private, no-store' : 'public, max-age=86400' });
    if (media.bytes?.length) return res.send(media.bytes);
    res.sendFile(path.join(config.uploadDir, filename), { dotfiles: 'allow' }, error => { if (error && !res.headersSent) res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Image not found.' } }); });
  };
}
function uploadAdmin(config) {
  return async (req, res) => {
    if (!req.file) fail(422, 'IMAGE_REQUIRED', 'Choose an image to upload.');
    const result = await storeImage(req.file, { config, visibility: 'public', ownerId: req.admin._id });
    return ok(res, { url: `${config.publicBaseUrl}${result.url}`, id: String(result.media._id), width: result.media.width, height: result.media.height }, undefined, 201);
  };
}
function managedFilename(url) {
  if (typeof url !== 'string') return null;
  let pathname;
  try { pathname = new URL(url, 'http://local.invalid').pathname; } catch { return null; }
  if (!/^\/(?:uploads|api\/v1\/admin\/media)\//.test(pathname)) return null;
  const filename = pathname.split('/').at(-1);
  return filenamePattern.test(filename) ? filename : null;
}
function imageUrls(record) {
  if (!record) return [];
  return [...['image', 'personImage', 'companyLogo'].map(field => record[field]), ...(record.members || []).map(member => member.image)].filter(url => managedFilename(url));
}
async function lockMediaReferences(data, session) {
  const filenames = [...new Set(imageUrls(data).map(managedFilename))];
  for (const filename of filenames) {
    const media = await Media.findOneAndUpdate({ filename }, { $inc: { referenceVersion: 1 } }, { session, returnDocument: 'after' });
    if (!media) fail(422, 'IMAGE_MISSING', 'A selected uploaded image no longer exists. Upload it again before saving.');
  }
}
async function hasImageReference(filename, session) {
  const pattern = new RegExp(`/(?:uploads|api/v1/admin/media)/${filename.replace('.', '\\.')}$`);
  for (const [model, fields] of [
    [models.Member, ['image']], [models.MemberApplication, ['image']], [models.Alumni, ['image']], [models.Advisor, ['image']],
    [models.Committee, ['members.image']], [models.EventNoticeActivity, ['image']], [models.GalleryItem, ['image']],
    [models.Sponsor, ['personImage', 'companyLogo']], [models.HeroSlide, ['image']],
  ]) {
    if (await model.exists({ $or: fields.map(field => ({ [field]: pattern })) }).session(session || null)) return true;
  }
  return false;
}
async function cleanupImages(urls, config) {
  const filenames = [...new Set(urls.map(managedFilename).filter(Boolean))];
  let count = 0;
  for (const filename of filenames) {
    let removed = false;
    await mongoose.connection.transaction(async session => {
      removed = false; // Reset on driver retries before deciding whether the file may be unlinked.
      const media = await Media.findOne({ filename }).session(session);
      if (!media || await hasImageReference(filename, session)) return;
      // Any concurrent resource write locks this media document before referencing it.
      await Media.deleteOne({ _id: media._id }, { session });
      removed = true;
    });
    if (removed) {
      if (config.mediaStorage === 'disk') {
        await fs.unlink(path.join(config.uploadDir, filename)).catch(error => { if (error.code !== 'ENOENT') console.error(JSON.stringify({ level: 'error', code: 'MEDIA_FILE_CLEANUP_FAILED' })); });
      }
      count++;
    }
  }
  return count;
}

module.exports = { MAX_MEDIA_BYTES, uploader, signature, storeImage, removeImage, publishImage, serveMedia, uploadAdmin, managedFilename, imageUrls, lockMediaReferences, hasImageReference, cleanupImages };
