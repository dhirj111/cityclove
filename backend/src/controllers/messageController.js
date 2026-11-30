// ============================================================
// CityClove — Message Controller
// Handles City Hall public chat + 1-on-1 Direct Messages & Business Enquiries
// ============================================================

const messageService = require('../services/messageService');
const { success, badRequest, error } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

// ── City Hall (Public Room) ───────────────────────────────────

const getMessages = asyncWrapper(async (req, res) => {
  const city = req.params.city;
  const limit = req.query.limit || 50;

  if (!city) return badRequest(res, 'City is required');

  const messages = await messageService.getMessages(city, parseInt(limit));
  return success(res, { messages });
});

const createMessage = asyncWrapper(async (req, res) => {
  const city = req.params.city;
  const { content, isAnonymous } = req.body;
  const author = req.user.id;

  if (!city || !content) return badRequest(res, 'City and content are required');

  const message = await messageService.saveMessage({ city, author, content, isAnonymous });
  
  // Emit via Socket.IO
  const io = require('../sockets').getIO();
  io.to(`city:${city}`).emit('chat:message', message);

  return success(res, { message }, 'Message sent', 201);
});

// ── Direct Messages & Business Enquiries ──────────────────────

const getConversations = asyncWrapper(async (req, res) => {
  const userId = req.user.id;
  const conversations = await messageService.getConversations(userId);
  return success(res, { conversations });
});

const getThread = asyncWrapper(async (req, res) => {
  const userId = req.user.id;
  const { partnerId } = req.params;
  const { shopSlug } = req.query;

  if (!partnerId) return badRequest(res, 'Partner ID is required');

  const thread = await messageService.getThread(userId, partnerId, shopSlug);
  return success(res, thread);
});

const sendDirect = asyncWrapper(async (req, res) => {
  const senderId = req.user.id;
  const { recipientId, content, shopSlug } = req.body;

  if (!content) return badRequest(res, 'Message content is required');
  if (!recipientId && !shopSlug) return badRequest(res, 'Recipient or shop slug is required');

  try {
    const message = await messageService.sendDirectMessage({
      senderId,
      recipientId,
      content,
      shopSlug,
    });
    return success(res, { message }, 'Message sent', 201);
  } catch (err) {
    return badRequest(res, err.message);
  }
});

module.exports = {
  getMessages,
  createMessage,
  getConversations,
  getThread,
  sendDirect,
};
