// ============================================================
// CityClove / CityClove — Shop Controller
// Handles seller shop registration, slug checks, reviews,
// messages, and Map GeoJSON feeds.
// ============================================================

const { v4: uuidv4 } = require('uuid');
const Shop = require('../models/Shop');
const { SHOP_CATEGORIES } = require('../models/Shop');
const { isUsingMock, getMockStore } = require('../config/db');
const { sanitizeUser } = require('../services/authService');
const { success, error, badRequest, forbidden } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const CATEGORY_LABELS = {
  milk_supply: 'Milk Supply',
  goods_by_farmer: 'Goods by Farmer',
  vegetable_farms: 'Vegetable Farms',
  msme_industries: 'MSME Industries',
  shop: 'Shop',
};

const normalizeSlug = (raw) =>
  String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const enrichShopMock = (shop, store) => {
  const ownerUser = store.users.find((u) => u._id === shop.owner);
  const owner = ownerUser ? sanitizeUser(ownerUser) : null;

  const reviews = (shop.reviews || [])
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((r) => {
      const authorUser = store.users.find((u) => u._id === r.author);
      return {
        ...r,
        author: authorUser ? sanitizeUser(authorUser) : { username: 'citizen', displayName: 'Citizen' },
      };
    });

  const messages = (shop.messages || [])
    .slice()
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((m) => {
      const senderUser = store.users.find((u) => u._id === m.sender);
      return {
        ...m,
        sender: senderUser ? sanitizeUser(senderUser) : { username: 'citizen', displayName: 'Citizen' },
      };
    });

  return {
    ...shop,
    categoryLabel: CATEGORY_LABELS[shop.category] || 'Shop',
    owner,
    reviews,
    messages,
  };
};

const buildShopsGeoJson = (shops) => ({
  type: 'FeatureCollection',
  features: shops
    .filter((s) => s.location && typeof s.location.lat === 'number' && typeof s.location.lng === 'number')
    .map((s) => ({
      type: 'Feature',
      id: String(s._id),
      geometry: {
        type: 'Point',
        coordinates: [Number(s.location.lng), Number(s.location.lat)],
      },
      properties: {
        shopId: String(s._id),
        name: String(s.name || ''),
        slug: String(s.slug || ''),
        category: String(s.category || 'shop'),
        categoryLabel: String(CATEGORY_LABELS[s.category] || 'Shop'),
        isOpen: Boolean(s.isOpen),
        ratingAverage: Number(s.ratingAverage || 0),
        ratingCount: Number(s.ratingCount || 0),
        wardNumber: String(s.location?.wardNumber || ''),
        wardName: String(s.location?.wardName || ''),
        address: String(s.location?.address || ''),
        allAreas: Boolean(s.areasCovered?.allAreas),
        ownerName: String(s.owner?.displayName || s.owner?.username || 'Seller'),
        ownerUsername: String(s.owner?.username || ''),
      },
    })),
});

const checkSlug = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.query.slug);
  if (!slug || slug.length < 3) {
    return success(res, { available: false, slug, reason: 'Slug must be at least 3 characters' });
  }

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const exists = store.shops.some((s) => s.slug === slug);
    return success(res, { available: !exists, slug });
  }

  const exists = await Shop.exists({ slug });
  return success(res, { available: !exists, slug });
});

const getShopsByCity = asyncWrapper(async (req, res) => {
  const { city } = req.params;
  if (!city) return badRequest(res, 'City is required');

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shops = store.shops
      .filter((s) => s.city === city)
      .map((s) => enrichShopMock(s, store));
    return success(res, { city, count: shops.length, shops, geojson: buildShopsGeoJson(shops) });
  }

  const docs = await Shop.find({ city })
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .lean();
  const shops = docs.map((s) => ({
    ...s,
    categoryLabel: CATEGORY_LABELS[s.category] || 'Shop',
  }));
  return success(res, { city, count: shops.length, shops, geojson: buildShopsGeoJson(shops) });
});

const getShopsByUser = asyncWrapper(async (req, res) => {
  const { userId } = req.params;

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shops = store.shops
      .filter((s) => s.owner === userId)
      .map((s) => enrichShopMock(s, store));
    return success(res, { shops });
  }

  const docs = await Shop.find({ owner: userId })
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .lean();
  const shops = docs.map((s) => ({
    ...s,
    categoryLabel: CATEGORY_LABELS[s.category] || 'Shop',
  }));
  return success(res, { shops });
});

const getShopBySlug = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shop = store.shops.find((s) => s.slug === slug);
    if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    return success(res, { shop: enrichShopMock(shop, store) });
  }

  const shop = await Shop.findOne({ slug })
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .populate('reviews.author', 'username displayName avatar city')
    .populate('messages.sender', 'username displayName avatar city')
    .lean();

  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  return success(res, {
    shop: {
      ...shop,
      categoryLabel: CATEGORY_LABELS[shop.category] || 'Shop',
    },
  });
});

const createShop = asyncWrapper(async (req, res) => {
  const ownerId = req.user.id;
  const {
    name,
    slug: rawSlug,
    category,
    about,
    servicesOffered,
    city,
    location,
    areasCovered,
    registrations,
  } = req.body;

  if (!name || !name.trim()) return badRequest(res, 'Shop title/name is required');
  if (!SHOP_CATEGORIES.includes(category)) return badRequest(res, 'Invalid shop category');

  const slug = normalizeSlug(rawSlug || name);
  if (!slug || slug.length < 3) {
    return badRequest(res, 'Shop URL slug must be at least 3 alphanumeric characters');
  }

  if (!location || typeof location.lat !== 'number' || typeof location.lng !== 'number') {
    return badRequest(res, 'Store creator location (lat, lng) is required');
  }

  const shopCity = city || req.user.city || 'Indore';
  const normalizedServices = Array.isArray(servicesOffered)
    ? servicesOffered.map((s) => String(s).trim()).filter(Boolean)
    : String(servicesOffered || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];

    if (store.shops.some((s) => s.slug === slug)) {
      return badRequest(res, `Shop URL "cityclove.com/shop/${slug}" is already taken`);
    }

    // Ensure user is marked as seller and set defaultArea if empty
    const user = store.users.find((u) => u._id === ownerId);
    if (user) {
      user.isSeller = true;
      if (!user.defaultArea && (location.wardName || location.address)) {
        user.defaultArea = location.wardName
          ? `Ward ${location.wardNumber} · ${location.wardName}`
          : location.address;
      }
      user.updatedAt = new Date();
    }

    const newShop = {
      _id: uuidv4(),
      owner: ownerId,
      name: name.trim(),
      slug,
      category,
      about: String(about || '').trim(),
      servicesOffered: normalizedServices,
      city: shopCity,
      location: {
        lat: location.lat,
        lng: location.lng,
        wardNumber: location.wardNumber ? String(location.wardNumber) : '',
        wardName: location.wardName || '',
        address: location.address || '',
      },
      areasCovered: {
        allAreas: !!areasCovered?.allAreas,
        wards: Array.isArray(areasCovered?.wards) ? areasCovered.wards : [],
      },
      registrations: {
        kiranaVyapariSanghNumber: String(registrations?.kiranaVyapariSanghNumber || '').trim(),
        msmeNumber: String(registrations?.msmeNumber || '').trim(),
      },
      isOpen: true,
      ratingAverage: 0,
      ratingCount: 0,
      reviews: [],
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.shops.push(newShop);
    return success(res, { shop: enrichShopMock(newShop, store) }, 'Shop registered successfully', 201);
  }

  const exists = await Shop.exists({ slug });
  if (exists) return badRequest(res, `Shop URL "cityclove.com/shop/${slug}" is already taken`);

  const User = require('../models/User');
  await User.findByIdAndUpdate(ownerId, {
    isSeller: true,
    ...(location.wardName ? { defaultArea: `Ward ${location.wardNumber} · ${location.wardName}` } : {}),
  });

  const created = await Shop.create({
    owner: ownerId,
    name: name.trim(),
    slug,
    category,
    about: String(about || '').trim(),
    servicesOffered: normalizedServices,
    city: shopCity,
    location,
    areasCovered: {
      allAreas: !!areasCovered?.allAreas,
      wards: Array.isArray(areasCovered?.wards) ? areasCovered.wards : [],
    },
    registrations: {
      kiranaVyapariSanghNumber: String(registrations?.kiranaVyapariSanghNumber || '').trim(),
      msmeNumber: String(registrations?.msmeNumber || '').trim(),
    },
    isOpen: true,
  });

  const populated = await Shop.findById(created._id)
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .lean();

  return success(res, { shop: populated }, 'Shop registered successfully', 201);
});

const updateShop = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);
  const userId = req.user.id;

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shop = store.shops.find((s) => s.slug === slug);
    if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    if (shop.owner !== userId) return forbidden(res, 'Only the shop owner can update this shop');

    const allowed = ['name', 'about', 'servicesOffered', 'areasCovered', 'registrations', 'isOpen', 'location'];
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) shop[k] = req.body[k];
    });
    shop.updatedAt = new Date();
    return success(res, { shop: enrichShopMock(shop, store) }, 'Shop updated');
  }

  const shop = await Shop.findOne({ slug });
  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  if (String(shop.owner) !== String(userId)) return forbidden(res, 'Only the shop owner can update this shop');

  const allowed = ['name', 'about', 'servicesOffered', 'areasCovered', 'registrations', 'isOpen', 'location'];
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) shop[k] = req.body[k];
  });
  await shop.save();

  return success(res, { shop }, 'Shop updated');
});

const addReview = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);
  const authorId = req.user.id;
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();

  if (!rating || rating < 1 || rating > 5) {
    return badRequest(res, 'Rating must be between 1 and 5');
  }

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shop = store.shops.find((s) => s.slug === slug);
    if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    if (String(shop.owner) === String(authorId)) {
      return badRequest(res, 'Shop owners cannot rate or review their own shop');
    }

    shop.reviews = shop.reviews || [];
    shop.reviews.push({
      _id: uuidv4(),
      author: authorId,
      rating,
      comment,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const sum = shop.reviews.reduce((acc, r) => acc + r.rating, 0);
    shop.ratingCount = shop.reviews.length;
    shop.ratingAverage = Number((sum / shop.ratingCount).toFixed(1));
    shop.updatedAt = new Date();

    return success(res, { shop: enrichShopMock(shop, store) }, 'Review submitted', 201);
  }

  const shop = await Shop.findOne({ slug });
  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  if (String(shop.owner) === String(authorId)) {
    return badRequest(res, 'Shop owners cannot rate or review their own shop');
  }

  shop.reviews.push({ author: authorId, rating, comment });
  const sum = shop.reviews.reduce((acc, r) => acc + r.rating, 0);
  shop.ratingCount = shop.reviews.length;
  shop.ratingAverage = Number((sum / shop.ratingCount).toFixed(1));
  await shop.save();

  const populated = await Shop.findById(shop._id)
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .populate('reviews.author', 'username displayName avatar city')
    .populate('messages.sender', 'username displayName avatar city')
    .lean();

  return success(res, { shop: populated }, 'Review submitted', 201);
});

const sendMessage = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);
  const senderId = req.user.id;
  const content = String(req.body.content || '').trim();

  if (!content) return badRequest(res, 'Message content is required');

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shop = store.shops.find((s) => s.slug === slug);
    if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    if (String(shop.owner) === String(senderId)) {
      return badRequest(res, 'You cannot send messages to your own shop');
    }

    const msgId = uuidv4();
    shop.messages = shop.messages || [];
    shop.messages.push({
      _id: msgId,
      sender: senderId,
      content,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    shop.updatedAt = new Date();

    // Also record in directMessages with isBusinessEnquiry: true
    store.directMessages = store.directMessages || [];
    store.directMessages.push({
      _id: msgId,
      author: senderId,
      recipient: shop.owner,
      content,
      city: shop.city,
      isBusinessEnquiry: true,
      shop: shop._id,
      shopName: shop.name,
      shopSlug: shop.slug,
      read: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return success(res, { shop: enrichShopMock(shop, store) }, 'Message sent', 201);
  }

  const shop = await Shop.findOne({ slug });
  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  if (String(shop.owner) === String(senderId)) {
    return badRequest(res, 'You cannot send messages to your own shop');
  }

  shop.messages.push({ sender: senderId, content });
  await shop.save();

  // Also record in Message model for inbox with isBusinessEnquiry: true
  const Message = require('../models/Message');
  const directMsg = await Message.create({
    author: senderId,
    recipient: shop.owner,
    content,
    city: shop.city,
    isBusinessEnquiry: true,
    shop: shop._id,
    shopName: shop.name,
    shopSlug: shop.slug,
    read: false,
  });

  // Real-time broadcast to shop owner
  try {
    const { getIO } = require('../sockets');
    const io = getIO();
    const populatedDM = await Message.findById(directMsg._id)
      .populate('author', 'username displayName avatar city')
      .populate('recipient', 'username displayName avatar city')
      .lean();
    io.to(`user:${shop.owner}`).emit('direct:message', populatedDM);
  } catch (err) {
    // Non-fatal if socket not connected
  }

  const populated = await Shop.findById(shop._id)
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .populate('reviews.author', 'username displayName avatar city')
    .populate('messages.sender', 'username displayName avatar city')
    .lean();

  return success(res, { shop: populated }, 'Message sent', 201);
});

const addProduct = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);
  const userId = req.user.id;
  const name = String(req.body.name || '').trim();
  const price = String(req.body.price || '').trim();
  const unit = String(req.body.unit || '').trim();

  if (!name) return badRequest(res, 'Product name is required');

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shop = store.shops.find((s) => s.slug === slug);
    if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    if (shop.owner !== userId) return forbidden(res, 'Only the shop owner can add products');

    shop.products = shop.products || [];
    shop.products.push({
      _id: uuidv4(),
      name,
      price,
      unit,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    shop.updatedAt = new Date();
    return success(res, { shop: enrichShopMock(shop, store) }, 'Product added', 201);
  }

  const shop = await Shop.findOne({ slug });
  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  if (String(shop.owner) !== String(userId)) return forbidden(res, 'Only the shop owner can add products');

  shop.products.push({ name, price, unit });
  await shop.save();

  const populated = await Shop.findById(shop._id)
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .populate('reviews.author', 'username displayName avatar city')
    .populate('messages.sender', 'username displayName avatar city')
    .lean();

  return success(res, { shop: { ...populated, categoryLabel: CATEGORY_LABELS[populated.category] || 'Shop' } }, 'Product added', 201);
});

const deleteProduct = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);
  const { productId } = req.params;
  const userId = req.user.id;

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const shop = store.shops.find((s) => s.slug === slug);
    if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    if (shop.owner !== userId) return forbidden(res, 'Only the shop owner can delete products');

    shop.products = (shop.products || []).filter((p) => String(p._id) !== String(productId));
    shop.updatedAt = new Date();
    return success(res, { shop: enrichShopMock(shop, store) }, 'Product deleted');
  }

  const shop = await Shop.findOne({ slug });
  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  if (String(shop.owner) !== String(userId)) return forbidden(res, 'Only the shop owner can delete products');

  shop.products = shop.products.filter((p) => String(p._id) !== String(productId));
  await shop.save();

  const populated = await Shop.findById(shop._id)
    .populate('owner', 'username displayName avatar city defaultArea isSeller badges')
    .populate('reviews.author', 'username displayName avatar city')
    .populate('messages.sender', 'username displayName avatar city')
    .lean();

  return success(res, { shop: { ...populated, categoryLabel: CATEGORY_LABELS[populated.category] || 'Shop' } }, 'Product deleted');
});

const deleteShop = asyncWrapper(async (req, res) => {
  const slug = normalizeSlug(req.params.slug);
  const userId = req.user.id;

  if (isUsingMock()) {
    const store = getMockStore();
    store.shops = store.shops || [];
    const idx = store.shops.findIndex((s) => s.slug === slug);
    if (idx === -1) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
    if (store.shops[idx].owner !== userId) return forbidden(res, 'Only the shop owner can delete this shop');

    store.shops.splice(idx, 1);
    return success(res, null, 'Shop deleted');
  }

  const shop = await Shop.findOne({ slug });
  if (!shop) return error(res, 'Shop not found', 404, 'SHOP_NOT_FOUND');
  if (String(shop.owner) !== String(userId)) return forbidden(res, 'Only the shop owner can delete this shop');

  await Shop.deleteOne({ _id: shop._id });
  return success(res, null, 'Shop deleted');
});

module.exports = {
  checkSlug,
  getShopsByCity,
  getShopsByUser,
  getShopBySlug,
  createShop,
  updateShop,
  deleteShop,
  addProduct,
  deleteProduct,
  addReview,
  sendMessage,
};
