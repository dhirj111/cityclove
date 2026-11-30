// ============================================================
// CityClove — Map & 3D GeoJSON Routes
// ============================================================

const express = require('express');
const router = express.Router();
const mapController = require('../controllers/mapController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/config/:city', optionalAuth, mapController.getMapConfig);
router.get('/layers/:city', optionalAuth, mapController.getMapLayers);
router.get('/posts/:city', optionalAuth, mapController.getRecentMapPosts);

// Editable Indore ward boundaries
router.put('/layers/Indore/wards', requireAuth, mapController.updateIndoreWards);
router.post('/layers/Indore/wards/reset', requireAuth, mapController.resetIndoreWards);

module.exports = router;
