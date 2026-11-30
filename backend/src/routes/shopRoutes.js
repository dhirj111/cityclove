// ============================================================
// CityClove / CityClove — Shop Routes
// ============================================================

const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/check-slug', shopController.checkSlug);
router.get('/city/:city', optionalAuth, shopController.getShopsByCity);
router.get('/user/:userId', optionalAuth, shopController.getShopsByUser);
router.get('/:slug', optionalAuth, shopController.getShopBySlug);

router.post('/', requireAuth, shopController.createShop);
router.patch('/:slug', requireAuth, shopController.updateShop);
router.delete('/:slug', requireAuth, shopController.deleteShop);
router.post('/:slug/products', requireAuth, shopController.addProduct);
router.delete('/:slug/products/:productId', requireAuth, shopController.deleteProduct);
router.post('/:slug/reviews', requireAuth, shopController.addReview);
router.post('/:slug/messages', requireAuth, shopController.sendMessage);

module.exports = router;
