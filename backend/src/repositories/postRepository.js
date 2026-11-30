// ============================================================
// CityClove — Post Repository
// ============================================================

const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class PostRepository extends BaseRepository {
  constructor() {
    const Post = isUsingMock() ? null : require('../models/Post');
    super(Post, 'posts');
  }

  async findByCity(city, options = {}) {
    return this.findAll({ city, isRemoved: false }, options);
  }

  async findByRoom(roomId, options = {}) {
    return this.findAll({ room: roomId, isRemoved: false }, options);
  }

  async findByAuthor(authorId, options = {}) {
    return this.findAll({ author: authorId, isRemoved: false }, options);
  }

  async findTrending(city, options = {}) {
    return this.findAll(
      { city, isRemoved: false },
      { sort: { trendingScore: -1 }, ...options }
    );
  }

  async findHot(city, options = {}) {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
    if (isUsingMock()) {
      const store = getMockStore();
      let results = store.posts.filter(p =>
        p.city === city &&
        !p.isRemoved &&
        p.commentCount > 5 &&
        new Date(p.createdAt) > threeHoursAgo
      );
      results.sort((a, b) => b.commentCount - a.commentCount);
      if (options.skip) results = results.slice(options.skip);
      if (options.limit) results = results.slice(0, options.limit);
      return results;
    }
    const Post = require('../models/Post');
    return Post.find({
      city,
      isRemoved: false,
      commentCount: { $gt: 5 },
      createdAt: { $gt: threeHoursAgo },
    })
      .sort({ commentCount: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 10)
      .lean();
  }

  async toggleLike(postId, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const post = store.posts.find(p => p._id === postId);
      if (!post) return null;
      const liked = post.likes.includes(userId);
      if (liked) {
        post.likes = post.likes.filter(id => id !== userId);
      } else {
        post.likes.push(userId);
      }
      post.updatedAt = new Date();
      return { post, liked: !liked };
    }
    const Post = require('../models/Post');
    const post = await Post.findById(postId);
    if (!post) return null;
    const liked = post.likes.some(id => String(id) === String(userId));
    if (liked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
    }
    await post.save();
    return { post: post.toObject(), liked: !liked };
  }

  async toggleRepost(postId, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const post = store.posts.find(p => p._id === postId);
      if (!post) return null;
      const reposted = post.reposts.some(id => String(id) === String(userId));
      if (reposted) {
        post.reposts = post.reposts.filter(id => String(id) !== String(userId));
      } else {
        post.reposts.push(userId);
      }
      post.updatedAt = new Date();
      return { post, reposted: !reposted };
    }
    const Post = require('../models/Post');
    const post = await Post.findById(postId);
    if (!post) return null;
    const reposted = post.reposts.some(id => String(id) === String(userId));
    if (reposted) post.reposts.pull(userId);
    else post.reposts.push(userId);
    await post.save();
    return { post: post.toObject(), reposted: !reposted };
  }

  async incrementCommentCount(postId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const post = store.posts.find(p => p._id === postId);
      if (post) { post.commentCount++; post.updatedAt = new Date(); }
      return post;
    }
    return require('../models/Post').findByIdAndUpdate(
      postId,
      { $inc: { commentCount: 1 } },
      { new: true, lean: true }
    );
  }

  async updateTrendingScore(postId, score) {
    return this.update(postId, { trendingScore: score });
  }

  async searchPosts(query, city) {
    if (isUsingMock()) {
      const store = getMockStore();
      const re = new RegExp(query, 'i');
      let results = store.posts.filter(p =>
        !p.isRemoved && (
          re.test(p.content || '') ||
          (p.hashtags && p.hashtags.some(h => re.test(h)))
        )
      );
      if (city) results = results.filter(p => p.city === city);
      return results.slice(0, 20);
    }
    const Post = require('../models/Post');
    const filter = {
      isRemoved: false,
      $or: [
        { content: { $regex: query, $options: 'i' } },
        { hashtags: { $regex: query, $options: 'i' } },
      ],
    };
    if (city) filter.city = city;
    return Post.find(filter).sort({ createdAt: -1 }).limit(20).lean();
  }
}

module.exports = new PostRepository();
