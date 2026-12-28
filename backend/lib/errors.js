class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
const fail = (status, code, message, details) => { throw new ApiError(status, code, message, details); };
const ok = (res, data, meta, status = 200) => res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;
  let status = error.status || 500;
  let code = error.code || 'INTERNAL_ERROR';
  let message = error.message;
  let details = error.details;
  if (error.name === 'ValidationError') {
    status = 422; code = 'VALIDATION_ERROR'; message = 'Please check the submitted details.';
    details = Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, value.message]));
  } else if (error.name === 'CastError') {
    status = 400; code = 'INVALID_ID'; message = 'The supplied identifier is invalid.';
  } else if (error.code === 11000) {
    status = 409; code = 'CONFLICT'; message = 'A record with these unique details already exists.';
  } else if (error.type === 'entity.too.large' || error.code === 'LIMIT_FILE_SIZE') {
    status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'The submitted file or request is too large.';
  } else if (error.name === 'MulterError') {
    status = 422; code = 'INVALID_UPLOAD'; message = 'Upload one JPEG, PNG or WebP image in the image field.';
  } else if (error.type === 'entity.parse.failed') {
    status = 400; code = 'INVALID_JSON'; message = 'The request body is not valid JSON.';
  }
  if (status >= 500) {
    message = 'The service could not complete this request. Please try again.';
    code = 'INTERNAL_ERROR';
    // Deliberately omit bodies, cookies, credentials and database error messages.
    if (process.env.NODE_ENV !== 'test') console.error(JSON.stringify({ level: 'error', requestId: req.id, code, type: error.name }));
  }
  res.status(status).json({ success: false, message, error: { code, message, ...(details ? { details } : {}), requestId: req.id } });
}
module.exports = { ApiError, fail, ok, errorHandler };
