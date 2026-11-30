// ============================================================
// CityClove — Publisher Routes
// ============================================================

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController'); // Reusing admin controller for simplicity
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);
router.use(requireRole(['admin', 'publisher']));

router.post('/breaking-news', adminController.publishBreakingNews);

module.exports = router;
