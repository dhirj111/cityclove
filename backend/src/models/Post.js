const mongoose = require('mongoose');
const { Schema } = mongoose;

const postSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isAnonymous: { type: Boolean, default: false },
    city: { type: String, enum: ['Indore', 'Bhopal', 'Ujjain', 'Dewas'], required: true },
    room: { type: Schema.Types.ObjectId, ref: 'Room' },
    type: { type: String, enum: ['text', 'image', 'poll', 'discussion'], default: 'text' },
    content: { type: String, maxlength: 500 },
    images: [{ type: String }],
    hashtags: [{ type: String }],
    mentions: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    poll: { type: Schema.Types.ObjectId, ref: 'Poll' },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reposts: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    commentCount: { type: Number, default: 0 },
    trendingScore: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isBreaking: { type: Boolean, default: false },
    pinnedToRoom: { type: Schema.Types.ObjectId, ref: 'Room' },
    isRemoved: { type: Boolean, default: false },
    location: {
      lat: { type: Number },
      lng: { type: Number },
      wardNumber: { type: String },
      wardName: { type: String },
      label: { type: String },
    },
  },
  { timestamps: true }
);

postSchema.index({ city: 1, createdAt: -1 });
postSchema.index({ city: 1, trendingScore: -1 });
postSchema.index({ city: 1, commentCount: -1 });
postSchema.index({ room: 1 });
postSchema.index({ author: 1 });
postSchema.index({ hashtags: 1 });

module.exports = mongoose.model('Post', postSchema);
