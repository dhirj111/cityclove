const mongoose = require('mongoose');
const { Schema } = mongoose;

const roomSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, unique: true, required: true },
    city: { type: String, enum: ['Indore', 'Bhopal', 'Ujjain', 'Dewas'], required: true },
    description: { type: String },
    icon: { type: String },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    memberCount: { type: Number, default: 0 },
    postCount: { type: Number, default: 0 },
    todayPostCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

roomSchema.index({ city: 1 });

module.exports = mongoose.model('Room', roomSchema);
