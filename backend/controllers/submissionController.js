const mongoose = require('mongoose');
const models = require('../models');
const { fail, ok } = require('../lib/errors');
const { validate, checkId, requireConsent, plainBody } = require('../lib/validation');
const { storeImage, removeImage, publishImage } = require('../services/media');
const { serializeMany, recordAudit } = require('../services/resources');
function submissionControllers(kind, config) {
  const isMember = kind === 'member-applications';
  const model = isMember ? models.MemberApplication : models.Alumni;
  return {
    submit: async (req, res) => {
      plainBody(req.body); requireConsent(req.body);
      const data = validate(kind, req.body, { allow: ['consent', 'website'] });
      if (data.image) fail(422, 'INVALID_IMAGE', 'Please upload your own image using the image file field. Image URLs are not accepted for public applications.');
      if (!isMember) delete data.active;
      if (await model.exists({ email: data.email }) || (isMember && await models.Member.exists({ email: data.email }))) fail(409, 'DUPLICATE_APPLICATION', 'An application or profile already exists for this email. Contact the Forum for corrections.');
      const stored = await storeImage(req.file, { config, visibility: 'private' });
      try {
        const application = await model.create({ ...data, ...(stored ? { image: stored.url } : {}), status: 'pending', consentAt: new Date() });
        ok(res, { id: String(application._id), status: 'pending', message: 'Your application has been received and is awaiting admin review.' }, undefined, 201);
      } catch (error) { if (stored) await removeImage(stored.media, config); throw error; }
    },
    review: async (req, res) => {
      checkId(req.params.id); plainBody(req.body);
      const { status, reviewNote = '' } = req.body;
      if (!['approved', 'rejected'].includes(status) || typeof reviewNote !== 'string' || reviewNote.length > 1000 || Object.keys(req.body).some(key => !['status', 'reviewNote'].includes(key))) fail(422, 'VALIDATION_ERROR', 'Choose approved or rejected and an optional note of at most 1,000 characters.');
      let reviewed;
      await mongoose.connection.transaction(async session => {
        const application = await model.findById(req.params.id).session(session);
        if (!application) fail(404, 'NOT_FOUND', 'Application not found.');
        if (application.status !== 'pending') {
          if (application.status === status) { reviewed = application.toObject(); return; }
          fail(409, 'ALREADY_REVIEWED', 'This application has already been reviewed.');
        }
        if (status === 'approved') {
          application.image = await publishImage(application.image, session);
          if (isMember) {
            const existing = await models.Member.findOne({ email: application.email }).session(session);
            if (existing) fail(409, 'MEMBER_EXISTS', 'A member already exists for this email address.');
            const fields = ['name', 'gender', 'department', 'session', 'college', 'upazila', 'image', 'email', 'phone', 'facebook', 'showEmail', 'showPhone'];
            const memberData = Object.fromEntries(fields.filter(field => application[field] !== undefined).map(field => [field, application[field]]));
            const [member] = await models.Member.create([{ ...memberData, active: true, applicationId: application._id }], { session });
            application.memberId = member._id;
          }
        }
        application.status = status; application.reviewedAt = new Date(); application.reviewedBy = req.admin._id; application.reviewNote = reviewNote.trim();
        await application.save({ session });
        await recordAudit(req, `review.${status}`, kind, application._id, ['status', 'reviewedAt', 'reviewedBy', 'reviewNote'], session);
        reviewed = application.toObject();
      });
      ok(res, (await serializeMany(kind, [reviewed], { isAdmin: true, config }))[0]);
    },
  };
}
async function submitContact(req, res) {
  plainBody(req.body); requireConsent(req.body);
  const data = validate('contact', req.body, { allow: ['consent', 'website'] });
  const record = await models.ContactMessage.create({ ...data, isRead: false, consentAt: new Date() });
  ok(res, { id: String(record._id), message: 'Your message has been received. The Forum will review it.' }, undefined, 201);
}
async function readContact(req, res) {
  const id = checkId(req.params.id); plainBody(req.body);
  if (typeof req.body.isRead !== 'boolean' || Object.keys(req.body).some(key => key !== 'isRead')) fail(422, 'VALIDATION_ERROR', 'Provide isRead as true or false.');
  const record = await models.ContactMessage.findByIdAndUpdate(id, { $set: { isRead: req.body.isRead, readAt: req.body.isRead ? new Date() : null, readBy: req.body.isRead ? req.admin._id : null } }, { returnDocument: 'after', runValidators: true });
  if (!record) fail(404, 'NOT_FOUND', 'Message not found.');
  await recordAudit(req, req.body.isRead ? 'mark-read' : 'mark-unread', 'contact', id);
  ok(res, { ...record.toObject(), id: String(record._id) });
}
module.exports = { submissionControllers, submitContact, readContact };
