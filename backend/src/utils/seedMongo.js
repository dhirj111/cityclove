// ============================================================
// CityClove / CityClove — MongoDB Seeder
// Seeds all mock store data into MongoDB "cityclove" database
// (including "stores" collection) when collections are empty.
// ============================================================

const mongoose = require('mongoose');
const User = require('../models/User');
const Room = require('../models/Room');
const Poll = require('../models/Poll');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Follow = require('../models/Follow');
const Report = require('../models/Report');
const Shop = require('../models/Shop');
const { initializeMockStore } = require('./seedData');

const seedMongoIfNeeded = async () => {
  const existingUsers = await User.countDocuments();
  const existingShops = await Shop.countDocuments();

  if (existingUsers > 0 && existingShops > 0) {
    return;
  }

  console.log('🌱 [DB] Seeding cityclove MongoDB collections...');
  const mock = await initializeMockStore();

  // Map every mock UUID -> deterministic/valid ObjectId
  const idMap = new Map();
  const mapId = (oldId) => {
    if (!oldId) return undefined;
    const key = String(oldId);
    if (!idMap.has(key)) {
      idMap.set(key, new mongoose.Types.ObjectId());
    }
    return idMap.get(key);
  };

  if (existingUsers === 0) {
    // 1. Rooms
    const roomDocs = (mock.rooms || []).map((r) => ({
      ...r,
      _id: mapId(r._id),
      moderators: (r.moderators || []).map(mapId),
    }));
    if (roomDocs.length) await Room.insertMany(roomDocs, { ordered: false }).catch(() => {});

    // 2. Users
    const userDocs = (mock.users || []).map((u) => ({
      ...u,
      _id: mapId(u._id),
      joinedRooms: (u.joinedRooms || []).map(mapId),
      bookmarks: (u.bookmarks || []).map(mapId),
    }));
    if (userDocs.length) await User.insertMany(userDocs, { ordered: false }).catch(() => {});

    // 3. Polls (extract from posts that have embedded poll objects)
    const pollDocs = [];
    const postDocs = (mock.posts || []).map((p) => {
      let pollId = undefined;
      if (p.poll && typeof p.poll === 'object') {
        pollId = mapId(p.poll._id);
        pollDocs.push({
          ...p.poll,
          _id: pollId,
          post: mapId(p._id),
          options: (p.poll.options || []).map((opt) => ({
            ...opt,
            _id: mapId(opt._id),
            votes: (opt.votes || []).map(mapId),
          })),
        });
      }
      return {
        ...p,
        _id: mapId(p._id),
        author: mapId(p.author),
        room: p.room ? mapId(p.room) : undefined,
        mentions: (p.mentions || []).map(mapId),
        poll: pollId,
        likes: (p.likes || []).map(mapId),
        reposts: (p.reposts || []).map(mapId),
        pinnedToRoom: p.pinnedToRoom ? mapId(p.pinnedToRoom) : undefined,
      };
    });

    if (pollDocs.length) await Poll.insertMany(pollDocs, { ordered: false }).catch(() => {});
    if (postDocs.length) await Post.insertMany(postDocs, { ordered: false }).catch(() => {});

    // 4. Comments
    const commentDocs = (mock.comments || []).map((c) => ({
      ...c,
      _id: mapId(c._id),
      post: mapId(c.post),
      author: mapId(c.author),
      parentComment: c.parentComment ? mapId(c.parentComment) : null,
      likes: (c.likes || []).map(mapId),
    }));
    if (commentDocs.length) await Comment.insertMany(commentDocs, { ordered: false }).catch(() => {});

    // 5. City Hall Messages
    const msgDocs = (mock.cityMessages || []).map((m) => ({
      ...m,
      _id: mapId(m._id),
      author: mapId(m.author),
    }));
    if (msgDocs.length) await Message.insertMany(msgDocs, { ordered: false }).catch(() => {});

    // 6. Notifications
    const notifDocs = (mock.notifications || []).map((n) => ({
      ...n,
      _id: mapId(n._id),
      recipient: mapId(n.recipient),
      sender: n.sender ? mapId(n.sender) : undefined,
      post: n.post ? mapId(n.post) : undefined,
    }));
    if (notifDocs.length) await Notification.insertMany(notifDocs, { ordered: false }).catch(() => {});

    // 7. Follows
    const followDocs = (mock.follows || []).map((f) => ({
      ...f,
      _id: mapId(f._id),
      follower: mapId(f.follower),
      following: mapId(f.following),
    }));
    if (followDocs.length) await Follow.insertMany(followDocs, { ordered: false }).catch(() => {});

    // 8. Reports
    const reportDocs = (mock.reports || []).map((r) => ({
      ...r,
      _id: mapId(r._id),
      reporter: mapId(r.reporter),
      targetId: mapId(r.targetId),
    }));
    if (reportDocs.length) await Report.insertMany(reportDocs, { ordered: false }).catch(() => {});
  }

  // 9. Stores ("stores" collection in cityclove DB)
  if (existingShops === 0) {
    // Map shop owners to actual DB users by username if users already existed
    const allDbUsers = await User.find({}, '_id username').lean();
    const byUsername = new Map(allDbUsers.map((u) => [u.username, u._id]));
    const mockUsersById = new Map((mock.users || []).map((u) => [u._id, u.username]));

    const shopDocs = (mock.shops || []).map((s) => {
      const ownerUsername = mockUsersById.get(s.owner);
      const ownerId = byUsername.get(ownerUsername) || mapId(s.owner);

      return {
        ...s,
        _id: mapId(s._id),
        owner: ownerId,
        products: (s.products || []).map((p) => ({
          ...p,
          _id: mapId(p._id),
        })),
        reviews: (s.reviews || []).map((r) => {
          const rUsername = mockUsersById.get(r.author);
          return {
            ...r,
            _id: mapId(r._id),
            author: byUsername.get(rUsername) || mapId(r.author),
          };
        }),
        messages: (s.messages || []).map((m) => {
          const mUsername = mockUsersById.get(m.sender);
          return {
            ...m,
            _id: mapId(m._id),
            sender: byUsername.get(mUsername) || mapId(m.sender),
          };
        }),
      };
    });

    if (shopDocs.length) await Shop.insertMany(shopDocs, { ordered: false }).catch(() => {});
  }

  console.log('✅ [DB] Seeded all collections + stores into MongoDB cityclove!');
};

module.exports = { seedMongoIfNeeded };
