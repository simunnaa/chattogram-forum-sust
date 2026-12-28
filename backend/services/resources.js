const mongoose = require('mongoose');
const models = require('../models');
const { fail } = require('../lib/errors');
const { queryText, escapeRegex, checkId } = require('../lib/validation');
const resources = {
  members: { model: models.Member, search: ['name', 'department', 'session', 'college', 'upazila'], filters: ['department', 'session', 'upazila'], sort: { name: 1, _id: 1 } },
  advisors: { model: models.Advisor, search: ['name', 'designation', 'department', 'organization'], filters: ['department'], sort: { order: 1, _id: 1 } },
  committees: { model: models.Committee, search: ['name', 'term'], filters: [], sort: { number: -1, _id: 1 } },
  'events-notices': { model: models.EventNoticeActivity, search: ['title', 'description', 'category'], filters: ['category', 'type'], sort: { date: -1, _id: -1 } },
  alumni: { model: models.Alumni, search: ['name', 'department', 'profession', 'organization', 'country', 'city'], filters: ['department', 'session', 'country'], sort: { submittedAt: -1, _id: -1 } },
  'member-applications': { model: models.MemberApplication, search: ['name', 'email', 'department'], filters: ['department', 'session', 'upazila'], sort: { submittedAt: -1, _id: -1 } },
  gallery: { model: models.GalleryItem, search: ['title', 'description', 'category'], filters: ['category'], sort: { date: -1, _id: -1 } },
  sponsors: { model: models.Sponsor, search: ['companyName', 'type'], filters: ['type'], sort: { order: 1, _id: 1 } },
  'hero-slides': { model: models.HeroSlide, search: ['name', 'location'], filters: [], sort: { order: 1, _id: 1 } },
  contact: { model: models.ContactMessage, search: ['name', 'email', 'subject', 'message'], filters: [], sort: { createdAt: -1, _id: -1 } },
};
const publicFields = {
  members: ['name', 'gender', 'department', 'session', 'college', 'upazila', 'image', 'facebook', 'active'],
  alumni: ['name', 'gender', 'department', 'session', 'profession', 'organization', 'country', 'city', 'image', 'facebook', 'linkedin', 'bio'],
  advisors: ['name', 'designation', 'department', 'organization', 'bio', 'image', 'facebook', 'linkedin', 'active', 'order'],
  committees: ['number', 'name', 'term', 'startDate', 'endDate', 'description', 'active', 'members', 'legacyId'],
  'events-notices': ['committeeId', 'type', 'title', 'description', 'date', 'time', 'location', 'image', 'category', 'featured', 'important', 'published', 'legacyId'],
  gallery: ['title', 'description', 'category', 'date', 'image', 'committeeId', 'active', 'legacyId'],
  sponsors: ['companyName', 'companyLogo', 'website', 'active', 'order'],
  'hero-slides': ['image', 'name', 'location', 'active', 'order'],
};
function baseFilter(resource, isAdmin = false) {
  if (isAdmin) return {};
  if (resource === 'events-notices') return { published: true };
  if (resource === 'alumni') return { status: 'approved', active: true };
  return { active: true };
}
function todayDhaka(now = new Date()) {
  // Bangladesh is UTC+06:00 year-round; use IANA timezone for calendar dates.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
function eventStatus(item, now = new Date()) {
  if (item.type !== 'event') return undefined;
  if (!item.time) return item.date < todayDhaka(now) ? 'past' : 'upcoming';
  return new Date(`${item.date}T${item.time}:00+06:00`) < now ? 'past' : 'upcoming';
}
function statusCondition(status, now = new Date()) {
  const today = todayDhaka(now);
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  const started = now.getUTCSeconds() > 0 || now.getUTCMilliseconds() > 0;
  if (status === 'past') return { $or: [{ date: { $lt: today } }, { date: today, time: { $ne: '', $exists: true, [started ? '$lte' : '$lt']: time } }] };
  return { $or: [{ date: { $gt: today } }, { date: today, $or: [{ time: '' }, { time: { $exists: false } }, { time: { [started ? '$gt' : '$gte']: time } }] }] };
}
async function resolveCommittee(identifier, { publicOnly = false } = {}) {
  if (!identifier) return null;
  let filter;
  if (/^\d{1,6}$/.test(String(identifier))) filter = { legacyId: Number(identifier) };
  else filter = { _id: checkId(identifier) };
  const record = await models.Committee.findOne({ ...filter, ...(publicOnly ? { active: true } : {}) }).lean();
  if (!record) fail(404, 'NOT_FOUND', 'Committee not found.');
  return record;
}
async function buildFilter(resource, query, isAdmin = false) {
  const config = resources[resource];
  const allowed = new Set(['page', 'limit', 'search', ...config.filters, 'committee', 'committeeId', 'status', 'featured', 'important', ...(isAdmin ? ['active', 'published', 'isRead'] : [])]);
  for (const key of Object.keys(query)) if (!allowed.has(key)) fail(400, 'INVALID_QUERY', `Unknown filter: ${key}.`);
  const filter = baseFilter(resource, isAdmin);
  const search = queryText(query, 'search');
  if (search) filter.$or = config.search.map(field => ({ [field]: { $regex: escapeRegex(search), $options: 'i' } }));
  for (const field of config.filters) {
    const value = queryText(query, field);
    if (value && value !== 'all' && value !== 'All') filter[field] = field === 'session' ? value.replace(/[–—]/g, '-') : value;
  }
  const committee = queryText(query, 'committeeId') || queryText(query, 'committee');
  if (committee && committee !== 'all' && ['events-notices', 'gallery'].includes(resource)) filter.committeeId = (await resolveCommittee(committee))._id;
  if (resource === 'events-notices' && filter.type && !['event', 'notice', 'activity'].includes(filter.type)) fail(400, 'INVALID_QUERY', 'Choose event, notice or activity.');
  const status = queryText(query, 'status');
  const countsFilter = { ...filter }; delete countsFilter.type;
  if (status && status !== 'all') {
    if (resource === 'events-notices') {
      if (!['upcoming', 'past'].includes(status)) fail(400, 'INVALID_QUERY', 'Choose upcoming or past event status.');
      filter.type = 'event'; filter.$and = [...(filter.$and || []), statusCondition(status)];
    } else if (isAdmin && ['alumni', 'member-applications'].includes(resource)) {
      if (!['pending', 'approved', 'rejected'].includes(status)) fail(400, 'INVALID_QUERY', 'Choose a valid review status.');
      filter.status = status;
    } else fail(400, 'INVALID_QUERY', 'This resource does not support a status filter.');
  }
  for (const field of ['featured', 'important', ...(isAdmin ? ['active', 'published', 'isRead'] : [])]) {
    const value = queryText(query, field);
    if (value !== undefined) {
      if (!['true', 'false'].includes(value)) fail(400, 'INVALID_QUERY', `${field} must be true or false.`);
      if (!Object.hasOwn(config.model.schema.paths, field)) fail(400, 'INVALID_QUERY', `This resource does not support ${field}.`);
      filter[field] = value === 'true';
    }
  }
  return { filter, countsFilter };
}
async function filterOptions(resource, isAdmin = false) {
  const config = resources[resource], base = baseFilter(resource, isAdmin);
  const names = { department: 'departments', session: 'sessions', upazila: 'upazilas', country: 'countries', category: 'categories', type: 'types' };
  const results = await Promise.all(config.filters.map(field => config.model.distinct(field, base)));
  return Object.fromEntries(config.filters.map((field, index) => [names[field] || field, results[index].filter(Boolean).sort((a, b) => String(a).localeCompare(String(b)))]));
}
function normalize(record) {
  const raw = record?.toObject ? record.toObject() : record;
  const copy = JSON.parse(JSON.stringify(raw));
  copy.id = String(copy._id); copy.version = copy.__v || 0; delete copy.__v; delete copy.referenceVersion;
  return copy;
}
function profilePrivacy(record, fields) {
  const result = { id: String(record._id), _id: String(record._id) };
  for (const key of fields) if (record[key] !== undefined) result[key] = record[key];
  if (record.showEmail && record.email) result.email = record.email;
  if (record.showPhone && record.phone) result.phone = record.phone;
  return result;
}
async function serializeMany(resource, records, { isAdmin = false, config = {} } = {}) {
  if (!records.length) return [];
  const normalized = records.map(normalize);
  const current = resource === 'committees' ? await models.SiteSettings.findById('site').lean() : null;
  let committeeMap = {};
  if (['events-notices', 'gallery'].includes(resource)) {
    const ids = [...new Set(normalized.map(record => record.committeeId).filter(Boolean))];
    const committees = await models.Committee.find({ _id: { $in: ids } }).select('number name term legacyId').lean();
    committeeMap = Object.fromEntries(committees.map(record => [String(record._id), { id: String(record._id), _id: String(record._id), name: record.name, number: record.number, term: record.term, legacyId: record.legacyId }]));
  }
  return normalized.map(record => {
    const output = isAdmin ? record : profilePrivacy(record, publicFields[resource] || []);
    if (record.isDemo) output.isDemo = true;
    if (resource === 'committees') {
      output.isCurrent = output.current = String(current?.currentCommitteeId || '') === record.id;
      output.members = (record.members || []).map(member => isAdmin ? { ...member, id: String(member._id) } : profilePrivacy(member, ['name', 'gender', 'position', 'department', 'session', 'image', 'facebook', 'order']));
    }
    if (['events-notices', 'gallery'].includes(resource)) {
      output.committee = committeeMap[record.committeeId] || null;
      output.committeeTerm = output.committee?.term || '';
      if (resource === 'events-notices') output.status = eventStatus(record) || null;
    }
    for (const field of ['image', 'personImage', 'companyLogo']) {
      if (output[field] && /^\/(?:uploads|api\/v1\/admin\/media)\//.test(output[field])) output[field] = `${config.publicBaseUrl || ''}${output[field]}`;
    }
    return output;
  });
}
async function ensureReferences(resource, data, session) {
  await require('./media').lockMediaReferences(data, session);
  if (data.committeeId) {
    const locked = await models.Committee.findOneAndUpdate({ _id: data.committeeId }, { $inc: { referenceVersion: 1 } }, { session, returnDocument: 'after' });
    if (!locked) fail(422, 'INVALID_REFERENCE', 'The selected committee no longer exists.');
  }
  if (resource === 'committees' && data.members) {
    const memberIds = data.members.map(member => member.memberId).filter(Boolean);
    const count = await models.Member.countDocuments({ _id: { $in: memberIds } }).session(session || null);
    if (count !== new Set(memberIds).size) fail(422, 'INVALID_REFERENCE', 'A referenced member no longer exists.');
    if (memberIds.length) await models.Member.updateMany({ _id: { $in: memberIds } }, { $inc: { referenceVersion: 1 } }, { session });
    const ids = data.members.map(member => member._id).filter(Boolean);
    if (new Set(ids).size !== ids.length) fail(422, 'INVALID_MEMBERS', 'Committee member identifiers must be unique.');
  }
}
async function recordAudit(req, action, resource, resourceId, changes = [], session) {
  await models.AuditLog.create([{ actorId: req.admin?._id, action, resource, resourceId: String(resourceId), requestId: req.id, changes }], session ? { session } : {});
}
module.exports = { resources, baseFilter, todayDhaka, eventStatus, statusCondition, resolveCommittee, buildFilter, filterOptions, serializeMany, ensureReferences, recordAudit };
