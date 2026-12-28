const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { schemas: inputSchemas } = require('../backend/lib/validation');

// Inputs come from the executable validator. Public projections intentionally mirror
// backend/services/resources.js rather than reusing administrator record schemas.
const names = { members: 'Member', 'member-applications': 'MemberApplication', advisors: 'Advisor', committees: 'Committee', committeeMember: 'CommitteeMember', 'events-notices': 'Content', alumni: 'Alumni', gallery: 'GalleryItem', sponsors: 'Sponsor', 'hero-slides': 'HeroSlide', contact: 'ContactMessage' };
const publicFields = {
  members: ['name', 'gender', 'department', 'session', 'college', 'upazila', 'image', 'facebook', 'active'],
  alumni: ['name', 'gender', 'department', 'session', 'profession', 'organization', 'country', 'city', 'image', 'facebook', 'linkedin', 'bio'],
  advisors: ['name', 'designation', 'department', 'organization', 'bio', 'image', 'facebook', 'linkedin', 'active', 'order'],
  committees: ['number', 'name', 'term', 'startDate', 'endDate', 'description', 'active', 'members', 'legacyId'],
  'events-notices': ['committeeId', 'type', 'title', 'description', 'date', 'time', 'location', 'image', 'category', 'featured', 'important', 'published', 'legacyId'],
  gallery: ['title', 'description', 'category', 'date', 'image', 'committeeId', 'active', 'legacyId'],
  sponsors: ['companyName', 'companyLogo', 'website', 'active', 'order'],
  'hero-slides': ['image', 'name', 'location', 'active', 'order'],
  committeeMember: ['name', 'gender', 'position', 'department', 'session', 'image', 'facebook', 'order'],
};
const ref = name => ({ $ref: `#/components/schemas/${name}` });
const objectId = { type: 'string', pattern: '^[a-fA-F0-9]{24}$' };
const dateTime = { type: 'string', format: 'date-time' };
const nullableDateTime = { type: ['string', 'null'], format: 'date-time' };
const nullableId = { ...objectId, type: ['string', 'null'] };
const enumStatus = { type: 'string', enum: ['pending', 'approved', 'rejected'] };
const messageData = { type: 'object', additionalProperties: false, required: ['message'], properties: { message: { type: 'string' } } };
function property(rule) {
  if (rule.type === 'boolean') return { type: 'boolean' };
  if (rule.type === 'number') return { type: 'integer', minimum: rule.min, maximum: rule.max };
  if (rule.type === 'members') return { type: 'array', maxItems: 200, items: ref('CommitteeMemberInput') };
  const result = { type: rule.nullable ? ['string', 'null'] : 'string', ...(rule.max ? { maxLength: rule.max } : {}) };
  if (rule.type === 'enum') result.enum = rule.values;
  if (rule.type === 'email') result.format = 'email';
  if (rule.type === 'id') result.pattern = objectId.pattern;
  if (rule.type === 'date') result.format = 'date';
  if (rule.type === 'session') { result.pattern = '^\\d{4}[-–—](?:\\d{2}|\\d{4})$'; result.description = 'Academic session. En/em dashes normalize to an ASCII hyphen.'; }
  if (rule.type === 'time') result.pattern = '^([01]\\d|2[0-3]):[0-5]\\d$';
  if (rule.type === 'url') result.description = 'HTTP(S) URL without embedded credentials, or an allowed /images/, /uploads/ or /api/v1/admin/media/ path. Managed uploads must exist. Public applications use the separate upload-only submission schema.';
  if (rule.required && ['text', 'email', 'url'].includes(rule.type)) result.minLength = 1;
  if (!rule.required && ['email', 'date', 'time'].includes(rule.type)) return { anyOf: [result, { const: '' }], description: 'Optional; an empty string clears this field.' };
  return result;
}
const schemas = {};
for (const [resource, fields] of Object.entries(inputSchemas)) {
  const name = names[resource];
  const properties = Object.fromEntries(Object.entries(fields).map(([key, rule]) => [key, property(rule)]));
  schemas[`${name}Input`] = { type: 'object', additionalProperties: false, required: Object.entries(fields).filter(([, rule]) => rule.required).map(([key]) => key), properties };
  schemas[`${name}Patch`] = { ...structuredClone(schemas[`${name}Input`]), required: [], minProperties: 1 };
  schemas[`Admin${name}`] = { type: 'object', additionalProperties: false, required: ['id', '_id'], properties: {
    ...structuredClone(properties), id: objectId, _id: objectId,
    ...(resource !== 'committeeMember' ? { createdAt: dateTime, updatedAt: dateTime, version: { type: 'integer', minimum: 0 }, isDemo: { type: 'boolean' }, legacyId: { type: 'integer' } } : {}),
  } };
}
schemas.CommitteeMemberInput.properties.id = { ...objectId, description: 'Accepted alias for _id when preserving a previously returned snapshot.' };
schemas.CommitteeInput.properties.name.description = 'The server derives the ordinal name from number, even if a different name is sent.';
schemas.CommitteePatch.properties.name.description = schemas.CommitteeInput.properties.name.description;
schemas.CommitteePatch.properties.expectedVersion = { type: 'integer', minimum: 0, description: 'Use version from the latest admin GET. Stale edits return 409 VERSION_CONFLICT. This field is a request precondition, not a response field.' };
Object.assign(schemas.AdminCommittee.properties, { members: { type: 'array', items: ref('AdminCommitteeMember') }, version: { type: 'integer', minimum: 0 }, isCurrent: { type: 'boolean' }, current: { type: 'boolean' } });
for (const name of ['AdminMemberApplication', 'AdminContactMessage']) { delete schemas[name].properties.legacyId; delete schemas[name].properties.isDemo; }
schemas.AdminMember.properties.applicationId = objectId;
schemas.AdminMemberApplication.properties.memberId = objectId;
for (const name of ['Alumni', 'MemberApplication']) {
  delete schemas[`Admin${name}`].properties.createdAt;
  Object.assign(schemas[`Admin${name}`].properties, { status: enumStatus, submittedAt: dateTime, reviewedAt: nullableDateTime, reviewedBy: nullableId, reviewNote: { type: 'string', maxLength: 1000 }, consentAt: dateTime });
}
Object.assign(schemas.AdminContactMessage.properties, { isRead: { type: 'boolean' }, readAt: nullableDateTime, readBy: nullableId, consentAt: dateTime, __v: { type: 'integer', description: 'The mark-read response currently includes the Mongoose version; list/detail responses expose version instead.' } });
schemas.AdminAlumniCreateInput = structuredClone(schemas.AlumniInput);
schemas.AdminAlumniCreateInput.properties.status = { ...enumStatus, default: 'approved', description: 'Direct administrator creation defaults to approved. Public submission always creates pending.' };
schemas.CommitteeSummary = { type: 'object', additionalProperties: false, required: ['id', '_id', 'name', 'number', 'term'], properties: { id: objectId, _id: objectId, name: { type: 'string' }, number: { type: 'integer' }, term: { type: 'string' }, legacyId: { type: 'integer' } } };
const committeeAssociation = { committee: { anyOf: [ref('CommitteeSummary'), { type: 'null' }] }, committeeTerm: { type: 'string' } };
Object.assign(schemas.AdminContent.properties, committeeAssociation, { status: { type: ['string', 'null'], enum: ['upcoming', 'past', null], description: 'Derived in Asia/Dhaka for events; null for notices and activities.' } });
Object.assign(schemas.AdminGalleryItem.properties, committeeAssociation);
for (const [resource, fields] of Object.entries(publicFields)) {
  const name = names[resource];
  const properties = { id: objectId, _id: objectId };
  for (const field of fields) properties[field] = structuredClone(schemas[`Admin${name}`].properties[field] || { type: 'integer' });
  if (['members', 'alumni', 'advisors', 'committeeMember'].includes(resource)) {
    properties.email = { type: 'string', format: 'email', description: 'Present only when showEmail is true and a nonempty email exists.' };
    properties.phone = { type: 'string', description: 'Present only when showPhone is true and a nonempty phone exists.' };
  }
  if (resource !== 'committeeMember') properties.isDemo = { const: true, description: 'Included only for original development/sample records.' };
  if (resource === 'committees') Object.assign(properties, { members: { type: 'array', items: ref('PublicCommitteeMember') }, isCurrent: { type: 'boolean' }, current: { type: 'boolean' } });
  if (['events-notices', 'gallery'].includes(resource)) Object.assign(properties, committeeAssociation);
  if (resource === 'events-notices') properties.status = structuredClone(schemas.AdminContent.properties.status);
  schemas[`Public${name}`] = { type: 'object', additionalProperties: false, required: ['id', '_id'], properties };
}
schemas.Error = { type: 'object', required: ['success', 'error'], properties: { success: { const: false }, message: { type: 'string' }, error: { type: 'object', required: ['code', 'message'], properties: { code: { type: 'string' }, message: { type: 'string' }, details: { type: 'object', additionalProperties: { type: 'string' } }, requestId: { type: 'string' } } } } };
schemas.Pagination = { type: 'object', additionalProperties: false, required: ['page', 'limit', 'total', 'totalPages', 'filters', 'demoData'], properties: { page: { type: 'integer', minimum: 1 }, limit: { type: 'integer', minimum: 1, maximum: 100 }, total: { type: 'integer', minimum: 0 }, totalPages: { type: 'integer', minimum: 0 }, filters: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } } }, counts: { type: 'object', additionalProperties: false, properties: Object.fromEntries(['all', 'upcoming', 'past', 'notices', 'activities'].map(name => [name, { type: 'integer', minimum: 0 }])) }, demoData: { type: 'boolean' } } };
schemas.AdminIdentity = { type: 'object', additionalProperties: false, required: ['id', '_id', 'username', 'name', 'role'], properties: { id: objectId, _id: objectId, username: { type: 'string' }, name: { type: 'string' }, role: { type: 'string', enum: ['admin', 'superadmin'] } } };
schemas.AuthSession = { type: 'object', additionalProperties: false, required: ['admin', 'csrfToken'], properties: { admin: ref('AdminIdentity'), csrfToken: { type: 'string', pattern: '^[a-f0-9]{64}$' } } };
schemas.HomeSummary = { type: 'object', additionalProperties: false, required: ['stats', 'currentCommittee', 'advisors', 'eventsNotices', 'gallery', 'sponsors', 'heroSlides', 'demoData'], properties: {
  stats: { type: 'object', additionalProperties: false, properties: Object.fromEntries(['members', 'alumni', 'committees', 'events', 'activities', 'advisors'].map(name => [name, { type: 'integer', minimum: 0 }])) },
  currentCommittee: { anyOf: [ref('PublicCommittee'), { type: 'null' }] }, advisors: { type: 'array', maxItems: 4, items: ref('PublicAdvisor') },
  eventsNotices: { type: 'array', maxItems: 14, items: ref('PublicContent') }, gallery: { type: 'array', maxItems: 8, items: ref('PublicGalleryItem') },
  sponsors: { type: 'array', maxItems: 30, items: ref('PublicSponsor') }, heroSlides: { type: 'array', maxItems: 30, items: ref('PublicHeroSlide') }, demoData: { type: 'boolean' },
} };
const countNames = ['members', 'advisors', 'committees', 'eventsNotices', 'events', 'notices', 'activities', 'alumni', 'pendingAlumni', 'pendingMembers', 'pendingMemberApplications', 'memberApplications', 'gallery', 'sponsors', 'heroSlides', 'unreadContacts', 'totalContacts'];
schemas.Dashboard = { type: 'object', additionalProperties: false, required: ['counts', 'recentApplications', 'recentContacts'], properties: {
  counts: { type: 'object', additionalProperties: false, properties: Object.fromEntries(countNames.map(name => [name, { type: 'integer', minimum: 0 }])) },
  recentApplications: { type: 'array', maxItems: 8, items: { type: 'object', additionalProperties: false, properties: { id: objectId, name: { type: 'string' }, type: { enum: ['member', 'alumni'] }, status: { const: 'pending' }, submittedAt: dateTime } } },
  recentContacts: { type: 'array', maxItems: 5, items: { type: 'object', additionalProperties: false, properties: { id: objectId, name: { type: 'string' }, subject: { type: 'string' }, isRead: { type: 'boolean' }, createdAt: dateTime } } },
} };
const envelope = (data, meta) => ({ type: 'object', required: ['success', 'data', ...(meta ? ['meta'] : [])], properties: { success: { const: true }, data, ...(meta ? { meta } : {}) } });
const errorDescriptions = { 400: 'Malformed JSON, invalid identifier or query', 401: 'Admin session or credentials invalid, expired, inactive or stale', 403: 'CSRF, origin, role or current-password check failed', 404: 'Record/image/endpoint not found or not public', 409: 'Duplicate, reviewed-state, stale-version, credential-version or reference conflict', 413: 'Body or upload exceeds its size limit', 422: 'Invalid field, missing consent, invalid image or missing reference', 429: 'Too many requests', 500: 'Internal error; implementation details are withheld' };
const responseComponents = Object.fromEntries(Object.entries(errorDescriptions).map(([status, description]) => [`Error${status}`, { description, ...(status === '429' ? { headers: { 'Retry-After': { schema: { type: 'string' }, description: 'Seconds until a retry may be attempted.' } } } : {}), content: { 'application/json': { schema: ref('Error') } } }]));
const errorRefs = codes => Object.fromEntries(codes.map(code => [code, { $ref: `#/components/responses/Error${code}` }]));
const body = schema => ({ required: true, content: { 'application/json': { schema } } });
const admin = [{ SessionCookie: [] }], mutate = [{ SessionCookie: [], CsrfHeader: [] }];
const strictId = { name: 'id', in: 'path', required: true, schema: objectId, description: 'The stable MongoDB ObjectId returned as id/_id.' };
const legacyId = { ...strictId, schema: { type: 'string', pattern: '^(?:[a-fA-F0-9]{24}|[0-9]{1,6})$' }, description: 'MongoDB ObjectId or a seeded numeric legacyId. Numeric values refer to legacyId, not the committee number.' };
const query = (name, resource) => {
  let schema = { type: 'string', maxLength: 160 }, description;
  if (['active', 'published', 'featured', 'important', 'isRead'].includes(name)) schema = { type: 'boolean' };
  if (name === 'type' && resource === 'events-notices') schema = { type: 'string', enum: ['event', 'notice', 'activity', 'all'] };
  if (name === 'status') schema = { type: 'string', enum: resource === 'events-notices' ? ['upcoming', 'past', 'all'] : ['pending', 'approved', 'rejected', 'all'] };
  if (name === 'committee' || name === 'committeeId') { schema = { type: 'string', maxLength: 160 }; description = 'ObjectId or original numeric legacyId; omit or use all for every committee. committeeId takes precedence over committee.'; }
  if (name === 'search') description = 'Case-insensitive literal substring search over resource-specific fields; regex metacharacters are escaped.';
  return { name, in: 'query', schema, ...(description ? { description } : {}) };
};
const commonList = [{ name: 'page', in: 'query', schema: { type: 'integer', default: 1, minimum: 1, maximum: 100000 } }, { name: 'limit', in: 'query', schema: { type: 'integer', default: 12, minimum: 1, maximum: 100 } }, query('search')];
const filters = { members: ['department', 'session', 'upazila'], advisors: ['department'], committees: [], 'events-notices': ['committeeId', 'committee', 'type', 'status', 'category', 'featured', 'important'], alumni: ['department', 'session', 'country'], gallery: ['committeeId', 'committee', 'category'], sponsors: ['type'], 'hero-slides': [], contact: ['isRead'], 'member-applications': ['department', 'session', 'upazila'] };
const paths = {};
let operationNumber = 0;
function operation(summary, options = {}) {
  const { data = messageData, requestBody, security = [], parameters, status = 200, paginated = false, description, meta, write = false, errors, example } = options;
  const protectedRead = security === admin;
  const codes = errors || [...new Set([400, 403, 404, 429, 500, ...(protectedRead || (security === mutate && !options.anonymous) ? [401] : []), ...(write ? [409, 413, 422] : [])])];
  return { operationId: `csfOperation${++operationNumber}`, summary, ...(description ? { description } : {}), security,
    ...(parameters ? { parameters } : {}), ...(requestBody ? { requestBody } : {}),
    responses: { [status]: { description: 'Successful request', content: { 'application/json': { schema: envelope(data, paginated ? ref('Pagination') : meta), ...(example ? { example } : {}) } } }, ...errorRefs(codes) },
  };
}
for (const resource of Object.keys(publicFields).filter(name => name !== 'committeeMember')) {
  const name = names[resource];
  const description = resource === 'alumni' ? 'Only approved, active alumni. No review fields, consent metadata or visibility flags are returned. Email/phone appear only when explicitly opted in.' : resource === 'events-notices' ? 'Only published content. Omit type and status to include events, notices and activities together. status=upcoming/past forces type=event; notices/activities have status:null.' : 'Only active records. Public schemas are explicit projections; administrator-only metadata is excluded.';
  paths[`/${resource}`] = { get: operation(`List public ${resource}`, { data: { type: 'array', items: ref(`Public${name}`) }, paginated: true, parameters: [...commonList, ...filters[resource].map(name => query(name, resource))], description }) };
  paths[`/${resource}/{id}`] = { get: operation(`Read public ${resource}`, { data: ref(`Public${name}`), parameters: [['committees', 'gallery'].includes(resource) ? legacyId : strictId] }) };
}
paths['/committees/current'] = { get: operation('Read the active current committee, or null when none is configured', { data: { anyOf: [ref('PublicCommittee'), { type: 'null' }] } }) };
paths['/home-summary'] = { get: operation('Read public counts and Home previews', { data: ref('HomeSummary'), meta: { type: 'object', properties: { demoData: { type: 'boolean' } } }, description: 'Selects up to 4 upcoming events (featured first, then soonest date), 2 latest past events, 4 latest notices and 4 latest activities independently. No mock fallback occurs when the database is empty.' }) };
for (const [resource, endpoint] of [['member-applications', '/members/applications'], ['alumni', '/alumni/submissions']]) {
  const name = names[resource], schema = structuredClone(schemas[`${name}Input`]);
  delete schema.properties.active;
  schema.properties.image = { const: '', description: 'Omit image for JSON, or leave empty. Nonempty image URL strings are rejected. For photos use multipart image.' };
  Object.assign(schema.properties, { consent: { type: 'boolean', const: true }, website: { type: 'string', maxLength: 0, default: '', description: 'Anti-spam honeypot; must be empty.' }, showEmail: { type: 'boolean', default: false }, showPhone: { type: 'boolean', default: false } });
  schema.required.push('consent');
  schemas[`${name}Submission`] = schema;
  const multipart = structuredClone(schema);
  multipart.properties.image = { type: 'string', format: 'binary', description: 'Optional JPEG/PNG/WebP, default maximum 5 MiB. Private until approval. No SVG, animation or arbitrary image URL. Boolean form fields are sent as true/false text.' };
  schemas[`${name}MultipartSubmission`] = multipart;
  paths[endpoint] = { post: operation(`Submit ${resource} without a public account`, { security: mutate, anonymous: true, write: true, status: 201, requestBody: { required: true, content: { 'application/json': { schema: ref(`${name}Submission`) }, 'multipart/form-data': { schema: ref(`${name}MultipartSubmission`) } } }, data: { type: 'object', additionalProperties: false, required: ['id', 'status', 'message'], properties: { id: objectId, status: { const: 'pending' }, message: { type: 'string' } } }, description: 'Obtain an anonymous cookie/CSRF token first. The response confirms storage, not approval. Duplicate email returns 409; status/reviewer fields are server controlled.' }) };
}
const contactInput = structuredClone(schemas.ContactMessageInput);
Object.assign(contactInput.properties, { consent: { type: 'boolean', const: true }, website: { type: 'string', maxLength: 0, default: '' } }); contactInput.required.push('consent');
schemas.ContactSubmission = contactInput;
paths['/contact'] = { post: operation('Submit a private contact message', { security: mutate, anonymous: true, write: true, requestBody: body(ref('ContactSubmission')), status: 201, data: { type: 'object', required: ['id', 'message'], properties: { id: objectId, message: { type: 'string' } } }, description: 'There is no public GET /contact API and no outbound email is sent by this endpoint.' }) };
paths['/auth/csrf'] = { get: operation('Create/reuse a session and return its CSRF token', { data: { type: 'object', additionalProperties: false, required: ['csrfToken'], properties: { csrfToken: { type: 'string', pattern: '^[a-f0-9]{64}$' } } }, description: 'May set csf_session, an HttpOnly SameSite=Lax cookie. Anonymous sessions last one hour. Send credentials with future requests; send the returned token as X-CSRF-Token on every mutation.' }) };
paths['/auth/login'] = { post: operation('Sign in an active administrator and rotate session/CSRF token', { security: mutate, write: true, requestBody: body({ type: 'object', required: ['username', 'password'], properties: { username: { type: 'string', pattern: '^[a-zA-Z0-9._-]{3,64}$' }, password: { type: 'string', maxLength: 128 } } }), data: ref('AuthSession') }) };
paths['/auth/me'] = { get: operation('Verify an active administrator session and credential version', { security: admin, data: ref('AuthSession') }) };
paths['/auth/logout'] = { post: operation('Delete this session and clear its cookie', { security: mutate, anonymous: true, write: true, data: messageData }) };
paths['/auth/password'] = { patch: operation('Change password and invalidate previously issued admin sessions', { security: mutate, write: true, requestBody: body({ type: 'object', required: ['currentPassword', 'newPassword'], properties: { currentPassword: { type: 'string', maxLength: 128 }, newPassword: { type: 'string', minLength: 12, description: 'At least 12 characters, at most 72 UTF-8 bytes, with uppercase, lowercase and a digit; must differ from the current password.' } } }), data: messageData, description: 'Updates the credential version conditionally, rejects concurrent overwrites with 409, clears the current cookie and requires a new login. New sessions using the new credential version remain valid.' }) };
paths['/auth/profile'] = { patch: operation('Update the current admin display name', { security: mutate, write: true, requestBody: body({ type: 'object', additionalProperties: false, required: ['name'], properties: { name: { type: 'string', minLength: 1, maxLength: 120 } } }), data: { type: 'object', required: ['admin'], properties: { admin: ref('AdminIdentity') } } }) };
for (const resource of Object.keys(filters)) {
  const name = names[resource], extra = [];
  if (['alumni', 'member-applications'].includes(resource)) extra.push('status');
  if (!['member-applications', 'contact'].includes(resource)) extra.push(resource === 'events-notices' ? 'published' : 'active');
  paths[`/admin/${resource}`] = { get: operation(`List administrator ${resource}`, { security: admin, data: { type: 'array', items: ref(`Admin${name}`) }, paginated: true, parameters: [...commonList, ...[...new Set([...filters[resource], ...extra])].map(name => query(name, resource))], description: 'Includes private fields and inactive/unpublished/review states unless filters narrow the list.' }) };
  if (!['contact', 'member-applications'].includes(resource)) paths[`/admin/${resource}`].post = operation(`Create ${resource}`, { security: mutate, write: true, status: 201, requestBody: body(ref(resource === 'alumni' ? 'AdminAlumniCreateInput' : `${name}Input`)), data: ref(`Admin${name}`) });
  const detail = {
    get: operation(`Read administrator ${resource}`, { security: admin, parameters: [['committees', 'gallery'].includes(resource) ? legacyId : strictId], data: ref(`Admin${name}`) }),
    delete: operation(`Delete ${resource} with reference checks and media cleanup`, { security: mutate, write: true, parameters: [strictId], data: { type: 'object', additionalProperties: false, required: ['id', 'deleted'], properties: { id: objectId, deleted: { const: true } } }, description: 'Current/linked committees and members referenced by committee snapshots return 409. Deleting an approved membership application does not delete its Member. Managed media is removed only when no remaining record references it.' }),
  };
  if (resource !== 'contact') detail.patch = operation(`Patch allowed ${resource} fields`, { security: mutate, write: true, parameters: [strictId], requestBody: body(ref(`${name}Patch`)), data: ref(`Admin${name}`), description: resource === 'committees' ? 'Include expectedVersion from the latest admin GET. name is always derived from the effective committee number. Send the complete members array to replace assignments; preserve each existing _id.' : 'Review status is changed only through the dedicated /review endpoint, not a generic profile patch.' });
  paths[`/admin/${resource}/{id}`] = detail;
}
const reviewInput = { type: 'object', additionalProperties: false, required: ['status'], properties: { status: { type: 'string', enum: ['approved', 'rejected'] }, reviewNote: { type: 'string', maxLength: 1000 } } };
for (const resource of ['alumni', 'member-applications']) paths[`/admin/${resource}/{id}/review`] = { patch: operation(`Review a pending ${resource} record`, { security: mutate, write: true, parameters: [strictId], requestBody: body(reviewInput), data: ref(`Admin${names[resource]}`), description: 'Transactional review. Repeating the same completed outcome is idempotent; reversing it returns 409. Member approval creates a Member atomically. Alumni approval retains the existing profile.' }) };
paths['/admin/committees/{id}/make-current'] = { patch: operation('Atomically choose the current active committee', { security: mutate, write: true, parameters: [strictId], data: { type: 'object', additionalProperties: false, required: ['id', 'currentCommitteeId', 'isCurrent', 'current'], properties: { id: objectId, currentCommitteeId: objectId, isCurrent: { const: true }, current: { const: true } } }, description: 'No request body is required; {} may be sent. A missing/inactive target returns 409. The current flag cannot be assigned through ordinary CRUD.' }) };
paths['/admin/contact/{id}/read'] = { patch: operation('Mark a contact message read or unread', { security: mutate, write: true, parameters: [strictId], requestBody: body({ type: 'object', additionalProperties: false, required: ['isRead'], properties: { isRead: { type: 'boolean' } } }), data: ref('AdminContactMessage') }) };
paths['/admin/dashboard'] = { get: operation('Read counts and recent pending applications/messages', { security: admin, data: ref('Dashboard') }) };
paths['/admin/uploads'] = { post: operation('Upload a sanitized public image for an admin-managed resource', { security: mutate, write: true, status: 201, requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['image'], properties: { image: { type: 'string', format: 'binary' } } } } } }, data: { type: 'object', additionalProperties: false, required: ['url', 'id', 'width', 'height'], properties: { url: { type: 'string' }, id: objectId, width: { type: 'integer' }, height: { type: 'integer' } } }, description: 'JPEG/PNG/WebP; default 5 MiB (MAX_IMAGE_MB configurable). Still images only, 32–12000 pixels per side and at most 25 million pixels. Re-encodes WebP, strips metadata and resizes within 1920×1920. Store the returned URL in the resource. Unreferenced uploads can be pruned after 24 hours.' }) };
const filename = { name: 'filename', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f0-9-]{36}\\.webp$' } };
const imageResponse = description => ({ description, content: { 'image/webp': { schema: { type: 'string', format: 'binary' } } } });
paths['/admin/media/{filename}'] = { get: { operationId: 'readPrivateMedia', summary: 'Read stored media with administrator authorization', security: admin, parameters: [filename], responses: { 200: imageResponse('WebP with Cache-Control: private, no-store'), ...errorRefs([401, 403, 404, 429, 500]) } } };
paths['/uploads/{filename}'] = { get: { operationId: 'readPublicMedia', summary: 'Read a published WebP image', servers: [{ url: '/' }], security: [], parameters: [filename], description: 'This route is outside /api/v1. Private pending/rejected media returns 404. Public files use Cache-Control: public, max-age=86400.', responses: { 200: imageResponse('Public WebP'), ...errorRefs([403, 404, 500]) } } };
paths['/health/live'] = { get: { operationId: 'healthLive', summary: 'Process liveness', servers: [{ url: '/' }], security: [], responses: { 200: { description: 'Process is responding; does not assert database readiness', content: { 'application/json': { schema: envelope({ type: 'object', required: ['status'], properties: { status: { const: 'alive' } } }), example: { success: true, data: { status: 'alive' } } } } } } } };
paths['/health/ready'] = { get: { operationId: 'healthReady', summary: 'MongoDB connection readiness', servers: [{ url: '/' }], security: [], responses: {
  200: { description: 'Mongoose connection state is connected', content: { 'application/json': { schema: envelope({ type: 'object', required: ['status'], properties: { status: { const: 'ready' } } }), example: { success: true, data: { status: 'ready' } } } } },
  503: { description: 'Mongoose is not connected. This health response intentionally uses data rather than an API error object.', content: { 'application/json': { schema: { type: 'object', required: ['success', 'data'], properties: { success: { const: false }, data: { type: 'object', required: ['status'], properties: { status: { const: 'not-ready' } } } } }, example: { success: false, data: { status: 'not-ready' } } } } },
} } };
const document = { openapi: '3.1.0', info: { title: 'Chattogram Forum, SUST API', version: '2.0.0', description: 'Implemented source contract, not a statement of production deployment. Defaults to same-origin hosting. MongoDB replica set required for transactions. Public and administrator schemas are deliberately separate; only public projections appear on public read endpoints.' }, servers: [{ url: '/api/v1' }], paths, components: { securitySchemes: {
  SessionCookie: { type: 'apiKey', in: 'cookie', name: 'csf_session', description: 'HttpOnly opaque Mongo-backed session cookie. Anonymous sessions protect public writes; administrator endpoints require a currently active administrator and matching credential version. Secure in production; SameSite=Lax; no bearer/localStorage token.' },
  CsrfHeader: { type: 'apiKey', in: 'header', name: 'X-CSRF-Token', description: 'Synchronizer token from /auth/csrf or login. Keep in memory and refresh after session rotation.' },
}, responses: responseComponents, schemas } };

// Validate all local references and prevent accidental private schemas in public reads.
function resolve(pointer) { return pointer.slice(2).split('/').reduce((value, key) => value?.[key.replace(/~1/g, '/').replace(/~0/g, '~')], document); }
let references = 0;
function walk(value) {
  if (!value || typeof value !== 'object') return;
  if (value.$ref) { assert.ok(value.$ref.startsWith('#/'), 'Only local OpenAPI references expected'); assert.ok(resolve(value.$ref), `Unresolved reference: ${value.$ref}`); references++; }
  for (const child of Object.values(value)) walk(child);
}
walk(document);
for (const [name, schema] of Object.entries(schemas)) if (name.startsWith('Public')) {
  for (const key of ['reviewedBy', 'reviewedAt', 'reviewNote', 'consentAt', 'showEmail', 'showPhone', 'applicationId', 'memberId', 'version', 'password', 'authVersion']) assert.ok(!schema.properties[key], `${name} leaks private/internal property ${key}`);
}
const destination = path.join(__dirname, '../docs/openapi.json');
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.writeFileSync(destination, JSON.stringify(document, null, 2) + '\n');
JSON.parse(fs.readFileSync(destination, 'utf8'));
console.log(`OpenAPI 3.1 generated: ${Object.keys(paths).length} paths; ${Object.values(paths).reduce((count, item) => count + Object.keys(item).length, 0)} operations; ${references} resolved references.`);
