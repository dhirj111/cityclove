// ============================================================
// CityClove — Standardized API Response Helpers
// ============================================================

const success = (res, data = {}, message = '', statusCode = 200, pagination = null) => {
  const response = { success: true, data, message };
  if (pagination) response.pagination = pagination;
  return res.status(statusCode).json(response);
};

const created = (res, data = {}, message = 'Created successfully') => {
  return success(res, data, message, 201);
};

const error = (res, message = 'An error occurred', statusCode = 500, code = 'INTERNAL_ERROR') => {
  return res.status(statusCode).json({ success: false, error: message, code });
};

const notFound = (res, message = 'Resource not found') => {
  return error(res, message, 404, 'NOT_FOUND');
};

const unauthorized = (res, message = 'Unauthorized') => {
  return error(res, message, 401, 'UNAUTHORIZED');
};

const forbidden = (res, message = 'Forbidden') => {
  return error(res, message, 403, 'FORBIDDEN');
};

const badRequest = (res, message = 'Bad request', code = 'BAD_REQUEST') => {
  return error(res, message, 400, code);
};

const paginate = (page, limit, total) => ({
  page: parseInt(page),
  limit: parseInt(limit),
  total,
  hasMore: parseInt(page) * parseInt(limit) < total,
});

module.exports = { success, created, error, notFound, unauthorized, forbidden, badRequest, paginate };
