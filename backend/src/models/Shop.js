// ============================================================
// CityClove / CityClove — Shop Model (Mongoose)
// Standard schema for Seller Shops & Local Businesses
// ============================================================

const mongoose = require('mongoose');
const { Schema } = mongoose;

const SHOP_CATEGORIES = [
  'milk_supply',
  'goods_by_farmer',
  'vegetable_farms',
  'msme_industries',
  'shop',
];

const reviewSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

const shopMessageSchema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    price: { type: String, trim: true, maxlength: 40, default: '' },
    unit: { type: String, trim: true, maxlength: 30, default: '' },
  },
  { timestamps: true }
);

const shopSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/,
    },
    category: { type: String, enum: SHOP_CATEGORIES, required: true },
    about: { type: String, trim: true, maxlength: 600, default: '' },
    servicesOffered: [{ type: String, trim: true, maxlength: 60 }],
    city: { type: String, enum: ['Indore', 'Bhopal', 'Ujjain', 'Dewas'], required: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      wardNumber: { type: String, default: '' },
      wardName: { type: String, default: '' },
      address: { type: String, trim: true, maxlength: 200, default: '' },
    },
    areasCovered: {
      allAreas: { type: Boolean, default: false },
      wards: [
        {
          wardNumber: { type: String, required: true },
          wardName: { type: String, default: '' },
        },
      ],
    },
    registrations: {
      kiranaVyapariSanghNumber: { type: String, trim: true, maxlength: 60, default: '' },
      msmeNumber: { type: String, trim: true, maxlength: 60, default: '' },
    },
    isOpen: { type: Boolean, default: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    products: [productSchema],
    reviews: [reviewSchema],
    messages: [shopMessageSchema],
  },
  { timestamps: true, collection: 'stores' }
);

shopSchema.index({ city: 1, category: 1 });
shopSchema.index({ owner: 1 });

module.exports = mongoose.model('Shop', shopSchema);
module.exports.SHOP_CATEGORIES = SHOP_CATEGORIES;
