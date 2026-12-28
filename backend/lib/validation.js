const mongoose = require('mongoose');
const { fail } = require('./errors');
const t = (max, required = false) => ({ type: 'text', max, required });
const u = (required = false) => ({ type: 'url', max: 2048, required });
const b = { type: 'boolean' };
const em = (required = false) => ({ type: 'email', max: 254, required });
const date = (required = false) => ({ type: 'date', required });
const n = (min = 0, max = 100000) => ({ type: 'number', min, max });
const profile = {
  name: t(120, true), gender: { type: 'enum', values: ['male', 'female', 'other', 'prefer-not-to-say'] }, department: t(160, true),
  session: { type: 'session', max: 12, required: true }, image: u(), email: em(), phone: t(30), facebook: u(), showEmail: b, showPhone: b,
};
const schemas = {
  members: { ...profile, college: t(180, true), upazila: t(120, true), active: b },
  'member-applications': { ...profile, college: t(180, true), upazila: t(120, true), email: em(true), message: t(2000) },
  alumni: { ...profile, profession: t(160, true), organization: t(160), country: t(120, true), city: t(120), email: em(true), linkedin: u(), bio: t(2000), active: b },
  advisors: { name: t(120, true), designation: t(160, true), department: t(160), organization: t(200), bio: t(4000), image: u(), email: em(), phone: t(30), facebook: u(), linkedin: u(), active: b, order: n(), showEmail: b, showPhone: b },
  committees: { number: { ...n(1, 9999), required: true }, name: t(160), term: t(40, true), startDate: date(), endDate: date(), description: t(4000), active: b, members: { type: 'members' }, legacyId: n(1, 9999) },
  'events-notices': { committeeId: { type: 'id', required: true }, type: { type: 'enum', values: ['event', 'notice', 'activity'], required: true }, title: t(200, true), description: t(20000, true), date: date(true), time: { type: 'time' }, location: t(300), image: u(), category: t(100), featured: b, important: b, published: b },
  gallery: { title: t(200, true), description: t(4000), category: t(100), date: date(true), image: u(true), committeeId: { type: 'id', nullable: true }, active: b },
  sponsors: { personName: t(120), personImage: u(), companyName: t(180, true), companyLogo: u(), position: t(160), type: t(100), email: em(), website: u(), active: b, order: n() },
  'hero-slides': { image: u(true), name: t(180, true), location: t(180), active: b, order: n() },
  contact: { name: t(120, true), email: em(true), phone: t(30), subject: t(200, true), message: t(5000, true) },
  committeeMember: { ...profile, position: t(120, true), order: n(), _id: { type: 'id' }, memberId: { type: 'id', nullable: true } },
};
function plainBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'INVALID_BODY', 'Submit a JSON object or form fields.');
  return body;
}
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}
function valueFor(field, value, rule, errors) {
  const error = (message) => { errors[field] = message; return undefined; };
  if (value === null && rule.nullable) return null;
  if (rule.type === 'boolean') {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    return error('Choose true or false.');
  }
  if (rule.type === 'number') {
    if (typeof value !== 'number' && typeof value !== 'string') return error('Enter a valid number.');
    const number = Number(value);
    if (value === '' || !Number.isInteger(number) || number < rule.min || number > rule.max) return error(`Enter an integer from ${rule.min} to ${rule.max}.`);
    return number;
  }
  if (rule.type === 'members') {
    if (typeof value === 'string') { try { value = JSON.parse(value); } catch { return error('Provide a valid members array.'); } }
    if (!Array.isArray(value) || value.length > 200) return error('Provide at most 200 committee members.');
    return value.map(item => {
      if (item && item.id && !item._id && mongoose.isObjectIdOrHexString(item.id)) item = { ...item, _id: item.id };
      const { id, ...member } = item || {};
      return validate('committeeMember', member);
    });
  }
  if (typeof value !== 'string') return error('Enter text, not an object or list.');
  let normalized = value.trim().replace(/\u0000/g, '');
  if (rule.max && normalized.length > rule.max) return error(`Use at most ${rule.max} characters.`);
  if (!normalized) {
    if (rule.required) return error('This field is required.');
    if (rule.type === 'id') return rule.nullable ? null : undefined;
    return '';
  }
  if (rule.type === 'email') {
    normalized = normalized.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return error('Enter a valid email address.');
  } else if (rule.type === 'url') {
    if (/^\/(?:images|uploads|api\/v1\/admin\/media)\/[A-Za-z0-9_./-]+$/.test(normalized) && !normalized.includes('..')) return normalized;
    try { const url = new URL(normalized); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return error('Enter a public HTTP or HTTPS URL.'); } catch { return error('Enter a valid HTTP or HTTPS URL.'); }
  } else if (rule.type === 'enum') {
    normalized = normalized.toLowerCase();
    if (!rule.values.includes(normalized)) return error(`Choose ${rule.values.join(', ')}.`);
  } else if (rule.type === 'id') {
    if (!mongoose.isObjectIdOrHexString(normalized)) return error('Choose a valid record.');
  } else if (rule.type === 'date') {
    if (!validDate(normalized)) return error('Enter a valid date as YYYY-MM-DD.');
  } else if (rule.type === 'time') {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(normalized)) return error('Enter a time as HH:mm (24-hour time).');
  } else if (rule.type === 'session') {
    normalized = normalized.replace(/[–—]/g, '-');
    if (!/^\d{4}-(?:\d{2}|\d{4})$/.test(normalized)) return error('Enter an academic session such as 2023-24.');
  }
  return normalized;
}
function validate(resource, body, { partial = false, allow = [] } = {}) {
  plainBody(body);
  const schema = schemas[resource];
  const output = {}; const errors = {};
  const input = { ...body };
  if (input.displayOrder !== undefined && schema.order) { input.order = input.displayOrder; delete input.displayOrder; }
  for (const [key, value] of Object.entries(input)) {
    if (allow.includes(key)) continue;
    if (!Object.hasOwn(schema, key)) { errors[key] = 'This field cannot be changed here.'; continue; }
    const result = valueFor(key, value, schema[key], errors);
    if (result !== undefined) output[key] = result;
  }
  if (!partial) for (const [key, rule] of Object.entries(schema)) if (rule.required && (output[key] === undefined || output[key] === '')) errors[key] ||= 'This field is required.';
  if (Object.keys(errors).length) fail(422, 'VALIDATION_ERROR', 'Please check the submitted details.', errors);
  if (resource === 'committees') {
    if (output.number) output.name = `${ordinal(output.number)} Executive Committee`;
    if (output.startDate && output.endDate && output.startDate > output.endDate) fail(422, 'VALIDATION_ERROR', 'Committee end date must not be before its start date.');
  }
  return output;
}
function ordinal(number) { const n = Number(number), mod100 = n % 100; return `${n}${mod100 >= 11 && mod100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`; }
function checkId(value) { if (!mongoose.isObjectIdOrHexString(value)) fail(400, 'INVALID_ID', 'The supplied identifier is invalid.'); return value; }
function pagination(query) {
  const integer = (key, fallback, max) => {
    if (query[key] === undefined) return fallback;
    if (typeof query[key] !== 'string' || !/^\d+$/.test(query[key]) || +query[key] < 1 || +query[key] > max) fail(400, 'INVALID_QUERY', `${key} must be an integer from 1 to ${max}.`);
    return Number(query[key]);
  };
  return { page: integer('page', 1, 100000), limit: integer('limit', 12, 100) };
}
function queryText(query, field, max = 160) {
  if (query[field] === undefined || query[field] === '') return undefined;
  if (typeof query[field] !== 'string' || query[field].length > max) fail(400, 'INVALID_QUERY', `${field} must be short text.`);
  return query[field].trim();
}
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function requireConsent(body) {
  if (body.consent !== true && body.consent !== 'true') fail(422, 'CONSENT_REQUIRED', 'Please agree to the privacy notice before submitting.');
  if (body.website !== undefined && body.website !== '') fail(422, 'INVALID_SUBMISSION', 'The submission could not be accepted.');
}
function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) fail(422, 'WEAK_PASSWORD', 'Use 12–72 bytes with uppercase, lowercase and a number.');
}
module.exports = { schemas, validate, plainBody, validDate, ordinal, checkId, pagination, queryText, escapeRegex, requireConsent, validatePassword };
