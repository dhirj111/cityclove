const mongoose = require('mongoose');
const { Schema } = mongoose;

const pollOptionSchema = new Schema({
  text: { type: String, required: true },
  voters: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { _id: true });

const pollSchema = new Schema({
  question: { type: String, required: true },
  options: [pollOptionSchema],
  duration: { type: Number },
  expiresAt: { type: Date, required: true },
  post: { type: Schema.Types.ObjectId, ref: 'Post' },
});

module.exports = mongoose.model('Poll', pollSchema);
