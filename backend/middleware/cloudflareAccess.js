const { createRemoteJWKSet, jwtVerify } = require('jose');
const { ApiError } = require('../lib/errors');

function requireCloudflareAccess({ issuer, audience }) {
  const keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));

  return async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const token = req.get('Cf-Access-Jwt-Assertion');
    try {
      if (!token) throw new Error('Missing Access token.');
      const { payload } = await jwtVerify(token, keys, {
        issuer,
        audience,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'sub', 'email'],
      });
      if (typeof payload.email !== 'string' || !payload.email) {
        throw new Error('Missing Access identity.');
      }
    } catch {
      return next(new ApiError(403, 'ADMIN_ACCESS_REQUIRED', 'Open the admin page on the Forum domain and sign in with an approved email.'));
    }
    next();
  };
}

module.exports = { requireCloudflareAccess };
