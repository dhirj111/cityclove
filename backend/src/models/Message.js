const mongoose = require('mongoose');
const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    city: { type: String, enum: ['Indore', 'Bhopal', 'Ujjain', 'Dewas'] },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // for 1-on-1 direct messages & inquiries
    content: { type: String, required: true, maxlength: 1000 },
    isAnonymous: { type: Boolean, default: false },
    // Business Enquiry Fields:
    isBusinessEnquiry: { type: Boolean, default: false },
    shop: { type: Schema.Types.ObjectId, ref: 'Shop', default: null },
    shopName: { type: String, default: '' },
    shopSlug: { type: String, default: '' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

messageSchema.index({ city: 1, createdAt: -1 });
messageSchema.index({ author: 1, recipient: 1, createdAt: -1 });
messageSchema.index({ recipient: 1, read: 1 });
messageSchema.index({ shop: 1 });

module.exports = mongoose.model('Message', messageSchema);
