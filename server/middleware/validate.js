const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Collect express-validator errors and forward a structured 400 ApiError.
 */
const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field: e.path || e.param,
      message: e.msg,
    }));
    return next(new ApiError(400, errors[0]?.message || 'Validation failed', errors));
  }
  return next();
};

module.exports = validate;
