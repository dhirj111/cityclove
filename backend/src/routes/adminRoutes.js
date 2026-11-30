// ============================================================
// CityClove — Admin Routes
// ============================================================

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);
router.use(requireRole(['admin']));

router.get('/reports', adminController.getReports);
router.post('/reports/:id/resolve', adminController.resolveReport);
router.get('/dashboard-stats', adminController.getDashboardStats);

module.exports = router;
