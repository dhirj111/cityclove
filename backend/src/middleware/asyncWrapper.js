// ============================================================
// CityClove — Async Wrapper (eliminates try/catch in controllers)
// ============================================================

/**
 * Wraps an async route handler to automatically catch errors
 * and forward them to Express error middleware.
 */
const asyncWrapper = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncWrapper;
