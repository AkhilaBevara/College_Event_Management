const ApiError = require('../utils/ApiError');

/**
 * Restrict route access to users having one of the allowed roles.
 */
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!roles.includes(req.user.role)) {
    return next(
      new ApiError(403, `Access denied. Required role: ${roles.join(' or ')}`)
    );
  }
  return next();
};

module.exports = { authorize };
