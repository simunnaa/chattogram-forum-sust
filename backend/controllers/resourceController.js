const mongoose = require('mongoose');
const models = require('../models');
const { ok, fail } = require('../lib/errors');
const { validate, checkId, pagination, ordinal } = require('../lib/validation');
const { resources, baseFilter, buildFilter, filterOptions, serializeMany, ensureReferences, recordAudit, resolveCommittee, statusCondition } = require('../services/resources');
const { imageUrls, cleanupImages } = require('../services/media');
function resourceControllers(resource, config) {
  const { model, sort } = resources[resource];
  return {
    list: isAdmin => async (req, res) => {
      const { page, limit } = pagination(req.query);
      const { filter, countsFilter } = await buildFilter(resource, req.query, isAdmin);
      const [records, total, filters] = await Promise.all([model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(), model.countDocuments(filter), filterOptions(resource, isAdmin)]);
      const data = await serializeMany(resource, records, { isAdmin, config });
      let counts;
      if (resource === 'events-notices') {
        const [all, upcoming, past, notices, activities] = await Promise.all([
          model.countDocuments(countsFilter), model.countDocuments({ ...countsFilter, type: 'event', $and: [statusCondition('upcoming')] }),
          model.countDocuments({ ...countsFilter, type: 'event', $and: [statusCondition('past')] }), model.countDocuments({ ...countsFilter, type: 'notice' }), model.countDocuments({ ...countsFilter, type: 'activity' }),
        ]);
        counts = { all, upcoming, past, notices, activities };
      }
      ok(res, data, { page, limit, total, totalPages: Math.ceil(total / limit), filters, ...(counts ? { counts } : {}), demoData: data.some(item => item.isDemo) });
    },
    detail: isAdmin => async (req, res) => {
      let record;
      if (resource === 'committees') record = await resolveCommittee(req.params.id, { publicOnly: !isAdmin });
      else {
        const idQuery = /^\d{1,6}$/.test(req.params.id) && resource === 'gallery' ? { legacyId: Number(req.params.id) } : { _id: checkId(req.params.id) };
        record = await model.findOne({ ...idQuery, ...baseFilter(resource, isAdmin) }).lean();
      }
      if (!record) fail(404, 'NOT_FOUND', 'Record not found.');
      ok(res, (await serializeMany(resource, [record], { isAdmin, config }))[0]);
    },
    create: async (req, res) => {
      const data = validate(resource, req.body, { allow: resource === 'alumni' ? ['status'] : [] });
      if (resource === 'alumni') {
        if (req.body.status && !['approved', 'pending', 'rejected'].includes(req.body.status)) fail(422, 'VALIDATION_ERROR', 'Choose a valid alumni status.');
        data.status = req.body.status || 'approved';
        if (data.status !== 'pending') { data.reviewedAt = new Date(); data.reviewedBy = req.admin._id; }
      }
      let record;
      await mongoose.connection.transaction(async session => {
        await ensureReferences(resource, data, session);
        [record] = await model.create([data], { session });
        await recordAudit(req, 'create', resource, record._id, Object.keys(data), session);
      });
      ok(res, (await serializeMany(resource, [record], { isAdmin: true, config }))[0], undefined, 201);
    },
    update: async (req, res) => {
      const id = checkId(req.params.id);
      const data = validate(resource, req.body, { partial: true, allow: resource === 'committees' ? ['expectedVersion'] : [] });
      if (!Object.keys(data).length) fail(422, 'EMPTY_UPDATE', 'Provide at least one field to change.');
      const expectedVersion = req.body.expectedVersion;
      if (expectedVersion !== undefined && (!Number.isInteger(expectedVersion) || expectedVersion < 0)) fail(422, 'VALIDATION_ERROR', 'expectedVersion must be a non-negative integer.');
      let existing, previousImages = [];
      await mongoose.connection.transaction(async session => {
        existing = await model.findById(id).session(session);
        if (!existing) fail(404, 'NOT_FOUND', 'Record not found.');
        previousImages = imageUrls(existing.toObject());
        if (resource === 'committees') {
          data.name = `${ordinal(data.number || existing.number)} Executive Committee`;
          if (expectedVersion !== undefined && expectedVersion !== existing.__v) fail(409, 'VERSION_CONFLICT', 'This committee was changed by another administrator. Reload before saving.');
          if (data.active === false) {
            const current = await models.SiteSettings.findById('site').session(session).lean();
            if (String(current?.currentCommitteeId) === id) fail(409, 'CURRENT_COMMITTEE', 'Set another current committee before archiving this one.');
          }
          if ((data.startDate || existing.startDate) && (data.endDate || existing.endDate) && (data.startDate || existing.startDate) > (data.endDate || existing.endDate)) fail(422, 'VALIDATION_ERROR', 'Committee end date must not be before its start date.');
          existing.increment();
        }
        await ensureReferences(resource, data, session);
        Object.assign(existing, data); await existing.save({ session });
        await recordAudit(req, 'update', resource, id, Object.keys(data), session);
      });
      await cleanupImages(previousImages, config);
      ok(res, (await serializeMany(resource, [existing], { isAdmin: true, config }))[0]);
    },
    remove: async (req, res) => {
      const id = checkId(req.params.id);
      let previousImages = [];
      await mongoose.connection.transaction(async session => {
        const existing = await model.findById(id).session(session);
        if (!existing) fail(404, 'NOT_FOUND', 'Record not found.');
        if (resource === 'committees') {
          const current = await models.SiteSettings.findById('site').session(session).lean();
          // Sequential reads inside transactions: the MongoDB driver does not support parallel operations in a session.
          const events = await models.EventNoticeActivity.exists({ committeeId: id }).session(session);
          const gallery = await models.GalleryItem.exists({ committeeId: id }).session(session);
          if (String(current?.currentCommitteeId) === id || events || gallery) fail(409, 'COMMITTEE_IN_USE', 'This committee is current or has linked content. Archive it after choosing another current committee, preserving history.');
        }
        if (resource === 'members' && await models.Committee.exists({ 'members.memberId': id }).session(session)) fail(409, 'MEMBER_IN_USE', 'This member is referenced by a committee. Mark the member inactive to preserve history.');
        previousImages = imageUrls(existing.toObject());
        await model.deleteOne({ _id: id }, { session });
        await recordAudit(req, 'delete', resource, id, [], session);
      });
      await cleanupImages(previousImages, config);
      ok(res, { id, deleted: true });
    },
  };
}
async function makeCurrent(req, res) {
  const id = checkId(req.params.id);
  await mongoose.connection.transaction(async session => {
    // Writing the target coordinates with concurrent archive/delete and reference changes.
    const committee = await models.Committee.findOneAndUpdate({ _id: id, active: true }, { $inc: { referenceVersion: 1 } }, { session, returnDocument: 'after' });
    if (!committee) fail(409, 'INACTIVE_COMMITTEE', 'This committee no longer exists or is inactive. Reload and choose an active committee.');
    await models.SiteSettings.findOneAndUpdate({ _id: 'site' }, { $set: { currentCommitteeId: committee._id } }, { session, upsert: true, returnDocument: 'after', runValidators: true });
    await recordAudit(req, 'make-current', 'committees', id, [], session);
  });
  ok(res, { id, currentCommitteeId: id, isCurrent: true, current: true });
}
function currentCommittee(config) {
  return async (_req, res) => {
    const settings = await models.SiteSettings.findById('site').lean();
    const record = settings?.currentCommitteeId ? await models.Committee.findOne({ _id: settings.currentCommitteeId, active: true }).lean() : null;
    ok(res, record ? (await serializeMany('committees', [record], { config }))[0] : null);
  };
}
module.exports = { resourceControllers, makeCurrent, currentCommittee };
