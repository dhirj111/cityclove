// ============================================================
// CityClove — User Model (Mongoose)
// ============================================================

const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema(
  {
    mobile: { type: String, unique: true, sparse: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    googleId: { type: String, unique: true, sparse: true },
    emailVerified: { type: Boolean, default: false },
    username: { type: String, unique: true, lowercase: true, trim: true, required: true, minlength: 3, maxlength: 30 },
    displayName: { type: String, trim: true, maxlength: 50 },
    bio: { type: String, maxlength: 140, default: '' },
    avatar: { type: String, default: '' },
    city: { type: String, enum: ['Indore', 'Bhopal', 'Ujjain', 'Dewas'], required: true },
    role: { type: String, enum: ['user', 'admin', 'publisher'], default: 'user' },
    isAnonymous: { type: Boolean, default: false },
    joinedRooms: [{ type: Schema.Types.ObjectId, ref: 'Room' }],
    bookmarks: [{ type: Schema.Types.ObjectId, ref: 'Post' }],
    trustScore: { type: Number, default: 50, min: 0, max: 100 },
    badges: [{ type: String }],
    refreshToken: { type: String },
    otpHash: { type: String },
    otpExpiry: { type: Date },
    isActive: { type: Boolean, default: true },
    isSeller: { type: Boolean, default: false },
    defaultArea: { type: String, default: '' },
    publisherName: { type: String },
    publisherLogo: { type: String },
  },
  { timestamps: true }
);

userSchema.index({ city: 1 });

// Never return sensitive fields
userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.mobile;
  delete obj.refreshToken;
  delete obj.otpHash;
  delete obj.otpExpiry;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
