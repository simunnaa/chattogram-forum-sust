const bcrypt = require('bcryptjs');
const { Admin, Session, AuditLog } = require('../models');
const { fail, ok } = require('../lib/errors');
const { plainBody, validatePassword } = require('../lib/validation');
const { COOKIE_NAME, cookieOptions, createSession, publicAdmin } = require('../middleware/session');
const dummyHashPromise = bcrypt.hash('unused-comparison-password-42', 12);
function authControllers(config) {
  return {
    login: async (req, res) => {
      plainBody(req.body);
      const { username, password } = req.body;
      if (typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,64}$/.test(username.trim()) || typeof password !== 'string' || password.length > 128) fail(422, 'VALIDATION_ERROR', 'Enter a valid username and password.');
      const admin = await Admin.findOne({ username: username.trim().toLowerCase(), active: true }).select('+password');
      const valid = await bcrypt.compare(password, admin?.password || await dummyHashPromise);
      if (!admin || !valid) fail(401, 'INVALID_CREDENTIALS', 'The username or password is incorrect.');
      const session = await createSession(req, res, config, admin._id, admin.authVersion || 0);
      await Admin.updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } });
      await AuditLog.create({ actorId: admin._id, action: 'auth.login', requestId: req.id });
      ok(res, { admin: publicAdmin(admin), csrfToken: session.csrfToken });
    },
    me: async (req, res) => ok(res, { admin: publicAdmin(req.admin), csrfToken: req.session.csrfToken }),
    logout: async (req, res) => {
      if (req.session) await Session.deleteOne({ _id: req.session._id });
      res.clearCookie(COOKIE_NAME, cookieOptions(config));
      ok(res, { message: 'Signed out.' });
    },
    password: async (req, res) => {
      plainBody(req.body);
      const { currentPassword, newPassword } = req.body;
      if (typeof currentPassword !== 'string' || currentPassword.length > 128) fail(422, 'VALIDATION_ERROR', 'Enter the current password.');
      validatePassword(newPassword);
      const admin = await Admin.findById(req.admin._id).select('+password');
      if (!await bcrypt.compare(currentPassword, admin.password)) fail(403, 'PASSWORD_MISMATCH', 'The current password is incorrect.');
      if (await bcrypt.compare(newPassword, admin.password)) fail(422, 'PASSWORD_UNCHANGED', 'Choose a different password.');
      const expectedVersion = admin.authVersion || 0;
      const password = await bcrypt.hash(newPassword, 12);
      const changed = await Admin.findOneAndUpdate({ _id: admin._id, authVersion: expectedVersion }, { $set: { password }, $inc: { authVersion: 1 } }, { returnDocument: 'after' });
      if (!changed) fail(409, 'CREDENTIALS_CHANGED', 'Credentials changed while this request was processing. Sign in again before retrying.');
      // Late logins using an old hash may finish after this delete. requireAdmin independently rejects their stale authVersion.
      await Session.deleteMany({ adminId: admin._id, authVersion: { $lte: expectedVersion } });
      await AuditLog.create({ actorId: admin._id, action: 'auth.password.changed', requestId: req.id });
      res.clearCookie(COOKIE_NAME, cookieOptions(config));
      ok(res, { message: 'Password updated. Sign in again with your new password.' });
    },
    profile: async (req, res) => {
      plainBody(req.body);
      if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 120 || Object.keys(req.body).some(key => key !== 'name')) fail(422, 'VALIDATION_ERROR', 'Provide a display name of at most 120 characters.');
      req.admin.name = req.body.name.trim(); await req.admin.save();
      ok(res, { admin: publicAdmin(req.admin) });
    },
  };
}
module.exports = { authControllers };
