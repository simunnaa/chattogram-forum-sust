const mongoose = require('mongoose');
const { Schema } = mongoose;
const text = (max = 200, extra = {}) => ({ type: String, trim: true, maxlength: max, ...extra });
const email = { ...text(254), lowercase: true };
const url = text(2048);
const options = { timestamps: true, strict: 'throw' };
const profile = {
  name: text(120, { required: true }), gender: text(30, { enum: ['male', 'female', 'other', 'prefer-not-to-say'], default: 'prefer-not-to-say' }),
  department: text(160, { required: true }), session: text(12, { required: true }), image: url, email, phone: text(30), facebook: url,
  showEmail: { type: Boolean, default: false }, showPhone: { type: Boolean, default: false },
};
const adminSchema = new Schema({
  username: text(64, { required: true, lowercase: true, unique: true }), name: text(120),
  password: { type: String, required: true, select: false }, role: { type: String, enum: ['admin', 'superadmin'], default: 'admin' },
  active: { type: Boolean, default: true }, authVersion: { type: Number, default: 0 }, lastLoginAt: Date,
}, options);
const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true }, csrfToken: { type: String, required: true },
  adminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null }, authVersion: { type: Number, default: 0 }, expiresAt: { type: Date, required: true },
}, options);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ adminId: 1 });
const memberSchema = new Schema({
  ...profile, college: text(180, { required: true }), upazila: text(120, { required: true }), active: { type: Boolean, default: true },
  referenceVersion: { type: Number, default: 0 },
  applicationId: { type: Schema.Types.ObjectId, ref: 'MemberApplication' }, legacyId: Number,
}, options);
memberSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string', $gt: '' } } });
memberSchema.index({ active: 1, department: 1, session: 1, upazila: 1, name: 1 });
const review = {
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', required: true },
  reviewedAt: { type: Date, default: null }, reviewedBy: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
  reviewNote: text(1000), consentAt: Date,
};
const applicationSchema = new Schema({
  ...profile, college: text(180, { required: true }), upazila: text(120, { required: true }),
  email: { ...email, required: true, unique: true }, message: text(2000), ...review,
  memberId: { type: Schema.Types.ObjectId, ref: 'Member' },
}, { ...options, timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' } });
applicationSchema.index({ status: 1, submittedAt: -1 });
const alumniSchema = new Schema({
  ...profile, profession: text(160, { required: true }), organization: text(160), country: text(120, { required: true }), city: text(120),
  email: { ...email, required: true, unique: true }, linkedin: url, bio: text(2000), ...review, active: { type: Boolean, default: true }, legacyId: Number,
}, { ...options, collection: 'alumni', timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' } });
alumniSchema.index({ status: 1, active: 1, department: 1, country: 1, submittedAt: -1 });
const advisorSchema = new Schema({
  name: text(120, { required: true }), designation: text(160, { required: true }), department: text(160), organization: text(200), bio: text(4000),
  image: url, email, phone: text(30), facebook: url, linkedin: url, active: { type: Boolean, default: true }, order: { type: Number, default: 0 },
  showEmail: { type: Boolean, default: false }, showPhone: { type: Boolean, default: false }, legacyId: Number,
}, options);
advisorSchema.index({ active: 1, order: 1 });
const committeeMemberSchema = new Schema({
  ...profile, position: text(120, { required: true }), order: { type: Number, default: 0 }, memberId: { type: Schema.Types.ObjectId, ref: 'Member' },
});
const committeeSchema = new Schema({
  number: { type: Number, required: true, min: 1, max: 9999, unique: true }, name: text(160, { required: true }), term: text(40, { required: true }),
  startDate: text(10), endDate: text(10), description: text(4000), active: { type: Boolean, default: true },
  referenceVersion: { type: Number, default: 0 },
  members: { type: [committeeMemberSchema], default: [] }, legacyId: { type: Number, unique: true, sparse: true },
}, options);
committeeSchema.index({ active: 1, number: -1 });
const settingsSchema = new Schema({
  _id: { type: String, default: 'site' }, currentCommitteeId: { type: Schema.Types.ObjectId, ref: 'Committee', default: null },
}, options);
const contentSchema = new Schema({
  committeeId: { type: Schema.Types.ObjectId, ref: 'Committee', required: true },
  type: { type: String, enum: ['event', 'notice', 'activity'], required: true }, title: text(200, { required: true }), description: text(20000, { required: true }),
  date: text(10, { required: true }), time: text(5), location: text(300), image: url, category: text(100),
  featured: { type: Boolean, default: false }, important: { type: Boolean, default: false }, published: { type: Boolean, default: false }, legacyId: Number,
}, options);
contentSchema.index({ published: 1, committeeId: 1, type: 1, date: -1 });
contentSchema.index({ published: 1, featured: 1, date: -1 });
const gallerySchema = new Schema({
  title: text(200, { required: true }), description: text(4000), category: text(100, { default: 'Others' }), date: text(10, { required: true }),
  image: { ...url, required: true }, committeeId: { type: Schema.Types.ObjectId, ref: 'Committee', default: null },
  active: { type: Boolean, default: true }, legacyId: Number,
}, options);
gallerySchema.index({ active: 1, committeeId: 1, category: 1, date: -1 });
const sponsorSchema = new Schema({
  personName: text(120), personImage: url, companyName: text(180, { required: true }), companyLogo: url,
  position: text(160), type: text(100), email, website: url, active: { type: Boolean, default: true }, order: { type: Number, default: 0 }, legacyId: Number,
}, options);
sponsorSchema.index({ active: 1, order: 1 });
const heroSchema = new Schema({
  image: { ...url, required: true }, name: text(180, { required: true }), location: text(180), active: { type: Boolean, default: true }, order: { type: Number, default: 0 }, legacyId: Number,
}, options);
heroSchema.index({ active: 1, order: 1 });
const contactSchema = new Schema({
  name: text(120, { required: true }), email: { ...email, required: true }, phone: text(30), subject: text(200, { required: true }), message: text(5000, { required: true }),
  isRead: { type: Boolean, default: false }, readAt: Date, readBy: { type: Schema.Types.ObjectId, ref: 'Admin' }, consentAt: Date,
}, options);
contactSchema.index({ isRead: 1, createdAt: -1 });
const auditSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: 'Admin' }, action: text(100, { required: true }), resource: text(80),
  resourceId: text(100), requestId: text(100), changes: { type: [String], default: [] },
}, { timestamps: true });
auditSchema.index({ createdAt: -1 });
const mediaSchema = new Schema({ filename: { type: String, required: true, unique: true }, referenceVersion: { type: Number, default: 0 }, visibility: { type: String, enum: ['private', 'public'], default: 'private' }, contentType: { type: String, default: 'image/webp' }, size: Number, width: Number, height: Number, ownerId: { type: Schema.Types.ObjectId, ref: 'Admin' } }, options);
mediaSchema.add({ bytes: { type: Buffer, select: false } });
mediaSchema.index({ visibility: 1, createdAt: -1 });
const definitions = { Media: mediaSchema, Admin: adminSchema, Session: sessionSchema, Member: memberSchema, MemberApplication: applicationSchema, Alumni: alumniSchema, Advisor: advisorSchema, Committee: committeeSchema, SiteSettings: settingsSchema, EventNoticeActivity: contentSchema, GalleryItem: gallerySchema, Sponsor: sponsorSchema, HeroSlide: heroSchema, ContactMessage: contactSchema, AuditLog: auditSchema };
for (const name of ['Member', 'Alumni', 'Advisor', 'Committee', 'EventNoticeActivity', 'GalleryItem', 'Sponsor', 'HeroSlide']) definitions[name].add({ isDemo: { type: Boolean, default: false } });
const models = Object.fromEntries(Object.entries(definitions).map(([name, schema]) => [name, mongoose.models[name] || mongoose.model(name, schema)]));
module.exports = models;
