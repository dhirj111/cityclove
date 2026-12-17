// ============================================================
// CityClove — Message Service
// Handles City Hall public live chat + Direct 1-on-1 Messages & Shop Enquiries
// ============================================================

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const messageRepository = require('../repositories/messageRepository');
const { isUsingMock, getMockStore } = require('../config/db');
const { ANONYMOUS_NAMES } = require('../config/constants');
const Message = require('../models/Message');
const User = require('../models/User');
const Shop = require('../models/Shop');

const enrichMessages = async (messages) => {
  if (!messages || messages.length === 0) return [];
  const store = isUsingMock() ? getMockStore() : null;
  let userMap = new Map();

  if (store) {
    store.users.forEach((u) => userMap.set(String(u._id), u));
  } else {
    const authorIds = [
      ...new Set(
        messages
          .filter((m) => !m.isAnonymous && m.author)
          .map((m) => String(m.author._id || m.author))
      ),
    ];
    if (authorIds.length > 0) {
      const users = await User.find({ _id: { $in: authorIds } })
        .select('username displayName avatar city role')
        .lean();
      users.forEach((u) => userMap.set(String(u._id), u));
    }
  }

  return messages.map((m) => {
    const authorId = m.author ? String(m.author._id || m.author) : null;
    const author = authorId ? userMap.get(authorId) : null;
    return {
      ...m,
      author: m.isAnonymous
        ? {
            _id: authorId,
            username: 'anonymous',
            displayName: ANONYMOUS_NAMES[m.city] || 'Anonymous',
            avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=anon${m.city}`,
            isAnonymous: true,
          }
        : author
        ? {
            _id: author._id,
            username: author.username,
            displayName: author.displayName || author.username,
            avatar: author.avatar,
            city: author.city,
            role: author.role,
          }
        : null,
    };
  });
};

const getMessages = async (city, limit = 50) => {
  const messages = await messageRepository.findByCity(city, limit);
  return enrichMessages(messages);
};

const saveMessage = async ({ city, author, content, isAnonymous }) => {
  const msg = await messageRepository.createMessage({ city, author, content, isAnonymous: !!isAnonymous });
  const [enriched] = await enrichMessages([msg]);
  return enriched;
};

// ── Direct Messages & Business Enquiries ──────────────────────

const getConversations = async (userId) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const dms = store.directMessages || [];
    const userDMs = dms.filter(
      (m) => String(m.author) === String(userId) || String(m.recipient) === String(userId)
    );

    const groups = new Map();
    for (const m of userDMs) {
      const isSender = String(m.author) === String(userId);
      const partnerId = isSender ? String(m.recipient) : String(m.author);
      const convKey = m.isBusinessEnquiry && m.shopSlug ? `${partnerId}_shop_${m.shopSlug}` : partnerId;

      if (!groups.has(convKey)) {
        groups.set(convKey, {
          key: convKey,
          partnerId,
          messages: [],
          isBusinessEnquiry: !!m.isBusinessEnquiry,
          shopName: m.shopName || '',
          shopSlug: m.shopSlug || '',
          shopId: m.shop || null,
        });
      }
      groups.get(convKey).messages.push(m);
    }

    const conversations = [];
    for (const [key, conv] of groups.entries()) {
      const partnerUser = store.users.find((u) => String(u._id) === conv.partnerId);
      const sorted = conv.messages.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const lastMsg = sorted[0];
      const unreadCount = sorted.filter(
        (m) => String(m.recipient) === String(userId) && !m.read
      ).length;

      conversations.push({
        id: key,
        partner: partnerUser
          ? {
              _id: partnerUser._id,
              username: partnerUser.username,
              displayName: partnerUser.displayName || partnerUser.username,
              avatar: partnerUser.avatar,
              city: partnerUser.city,
              isSeller: !!partnerUser.isSeller,
            }
          : { username: 'user', displayName: 'User', avatar: '' },
        lastMessage: lastMsg,
        unreadCount,
        isBusinessEnquiry: conv.isBusinessEnquiry,
        shopName: conv.shopName,
        shopSlug: conv.shopSlug,
        updatedAt: lastMsg ? lastMsg.createdAt : new Date(),
      });
    }

    return conversations.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  // Real MongoDB mode
  const userObjId = new mongoose.Types.ObjectId(userId);
  const userDMs = await Message.find({
    $or: [{ author: userObjId }, { recipient: userObjId }],
    recipient: { $ne: null },
  })
    .sort({ createdAt: -1 })
    .populate('author', 'username displayName avatar city isSeller')
    .populate('recipient', 'username displayName avatar city isSeller')
    .lean();

  const groups = new Map();
  for (const m of userDMs) {
    const isSender = String(m.author?._id || m.author) === String(userId);
    const partner = isSender ? m.recipient : m.author;
    if (!partner) continue;
    const partnerId = String(partner._id || partner);
    const convKey = m.isBusinessEnquiry && m.shopSlug ? `${partnerId}_shop_${m.shopSlug}` : partnerId;

    if (!groups.has(convKey)) {
      groups.set(convKey, {
        key: convKey,
        partner,
        partnerId,
        messages: [],
        isBusinessEnquiry: !!m.isBusinessEnquiry,
        shopName: m.shopName || '',
        shopSlug: m.shopSlug || '',
        shopId: m.shop || null,
      });
    }
    groups.get(convKey).messages.push(m);
  }

  const conversations = [];
  for (const [key, conv] of groups.entries()) {
    const lastMsg = conv.messages[0];
    const unreadCount = conv.messages.filter(
      (m) => String(m.recipient?._id || m.recipient) === String(userId) && !m.read
    ).length;

    conversations.push({
      id: key,
      partner: {
        _id: conv.partner._id,
        username: conv.partner.username,
        displayName: conv.partner.displayName || conv.partner.username,
        avatar: conv.partner.avatar,
        city: conv.partner.city,
        isSeller: !!conv.partner.isSeller,
      },
      lastMessage: lastMsg,
      unreadCount,
      isBusinessEnquiry: conv.isBusinessEnquiry,
      shopName: conv.shopName,
      shopSlug: conv.shopSlug,
      updatedAt: lastMsg ? lastMsg.createdAt : new Date(),
    });
  }

  return conversations.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};

const getThread = async (userId, partnerId, shopSlug) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const dms = store.directMessages || [];
    let thread = dms.filter(
      (m) =>
        (String(m.author) === String(userId) && String(m.recipient) === String(partnerId)) ||
        (String(m.author) === String(partnerId) && String(m.recipient) === String(userId))
    );
    if (shopSlug) {
      thread = thread.filter((m) => m.shopSlug === shopSlug);
    }
    thread.forEach((m) => {
      if (String(m.recipient) === String(userId)) m.read = true;
    });

    const partnerUser = store.users.find((u) => String(u._id) === String(partnerId));
    return {
      partner: partnerUser
        ? {
            _id: partnerUser._id,
            username: partnerUser.username,
            displayName: partnerUser.displayName || partnerUser.username,
            avatar: partnerUser.avatar,
            city: partnerUser.city,
            isSeller: !!partnerUser.isSeller,
          }
        : null,
      messages: thread.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    };
  }

  const userObjId = new mongoose.Types.ObjectId(userId);
  const partnerObjId = new mongoose.Types.ObjectId(partnerId);

  const query = {
    $or: [
      { author: userObjId, recipient: partnerObjId },
      { author: partnerObjId, recipient: userObjId },
    ],
  };
  if (shopSlug) {
    query.shopSlug = shopSlug;
  }

  await Message.updateMany(
    { author: partnerObjId, recipient: userObjId, read: false, ...(shopSlug ? { shopSlug } : {}) },
    { read: true }
  );

  const messages = await Message.find(query)
    .sort({ createdAt: 1 })
    .populate('author', 'username displayName avatar city')
    .populate('recipient', 'username displayName avatar city')
    .lean();

  const partnerUser = await User.findById(partnerObjId)
    .select('username displayName avatar city isSeller defaultArea')
    .lean();

  return {
    partner: partnerUser,
    messages,
  };
};

const sendDirectMessage = async ({ senderId, recipientId, content, shopSlug }) => {
  if (!content || !content.trim()) throw new Error('Message content is required');

  let shop = null;
  let isBusinessEnquiry = false;
  let shopName = '';

  if (shopSlug) {
    if (isUsingMock()) {
      const store = getMockStore();
      shop = (store.shops || []).find((s) => s.slug === shopSlug);
    } else {
      shop = await Shop.findOne({ slug: shopSlug }).lean();
    }
    if (shop) {
      if (String(shop.owner) === String(senderId)) {
        throw new Error('You cannot send an enquiry to your own shop');
      }
      isBusinessEnquiry = true;
      shopName = shop.name;
      recipientId = String(shop.owner);
    }
  }

  if (String(senderId) === String(recipientId)) {
    throw new Error('You cannot message yourself');
  }

  if (isUsingMock()) {
    const store = getMockStore();
    store.directMessages = store.directMessages || [];
    const msg = {
      _id: uuidv4(),
      author: senderId,
      recipient: recipientId,
      content: content.trim(),
      city: shop?.city || 'Indore',
      isBusinessEnquiry,
      shop: shop ? shop._id : null,
      shopName,
      shopSlug: shop ? shop.slug : '',
      read: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.directMessages.push(msg);

    if (shop) {
      shop.messages = shop.messages || [];
      shop.messages.push({
        _id: msg._id,
        sender: senderId,
        content: msg.content,
        createdAt: msg.createdAt,
        updatedAt: msg.updatedAt,
      });
    }

    return msg;
  }

  const created = await Message.create({
    author: senderId,
    recipient: recipientId,
    content: content.trim(),
    city: shop?.city || 'Indore',
    isBusinessEnquiry,
    shop: shop ? shop._id : null,
    shopName,
    shopSlug: shop ? shop.slug : '',
    read: false,
  });

  if (shop) {
    await Shop.updateOne(
      { _id: shop._id },
      { $push: { messages: { sender: senderId, content: content.trim() } } }
    );
  }

  const populated = await Message.findById(created._id)
    .populate('author', 'username displayName avatar city')
    .populate('recipient', 'username displayName avatar city')
    .lean();

  try {
    const { getIO } = require('../sockets');
    const io = getIO();
    io.to(`user:${recipientId}`).emit('direct:message', populated);
    io.to(`user:${senderId}`).emit('direct:message', populated);
  } catch (err) {}

  return populated;
};

module.exports = {
  getMessages,
  saveMessage,
  getConversations,
  getThread,
  sendDirectMessage,
};
