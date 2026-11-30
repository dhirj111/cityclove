// ============================================================
// CityClove — Search Controller
// ============================================================

const searchService = require('../services/searchService');
const { success } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const search = asyncWrapper(async (req, res) => {
  const { q, type, city } = req.query;
  const userId = req.user ? req.user.id : null;

  const results = await searchService.search({ q, type, city, userId });
  return success(res, results);
});

module.exports = { search };
