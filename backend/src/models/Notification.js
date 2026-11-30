const mongoose = require('mongoose');
const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User' },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'mention', 'room_activity', 'breaking_news'],
      required: true,
    },
    post: { type: Schema.Types.ObjectId, ref: 'Post' },
    room: { type: Schema.Types.ObjectId, ref: 'Room' },
    previewText: { type: String, maxlength: 100 },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
