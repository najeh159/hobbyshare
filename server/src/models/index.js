import mongoose from 'mongoose';
import { CATEGORIES, CONDITIONS, CURRENCY_CODES } from '../constants.js';

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    countryCode: { type: String, trim: true, uppercase: true, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  passwordHash: { type: String, required: true, select: false },
  avatar: { type: String, default: '' },
  location: { type: locationSchema, default: () => ({}) },
  bio: { type: String, default: '', maxlength: 500 },
  phone: { type: String, default: '' },
  preferredCurrency: { type: String, enum: CURRENCY_CODES, default: 'EUR' },
  createdAt: { type: Date, default: Date.now },
});

export const User = mongoose.model('User', userSchema);

const listingSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 100 },
  description: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
  category: { type: String, required: true, enum: CATEGORIES, index: true },
  dailyPrice: { type: Number, required: true, min: 1, max: 100000 },
  currency: { type: String, required: true, enum: CURRENCY_CODES },
  images: {
    type: [String],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 6,
      message: 'Add between 1 and 6 photos.',
    },
  },
  location: {
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    countryCode: { type: String, required: true, trim: true, uppercase: true, index: true },
  },
  condition: { type: String, required: true, enum: CONDITIONS },
  availability: {
    from: { type: Date, required: true, default: () => new Date() },
    to: { type: Date, required: true, default: () => new Date(Date.now() + 365 * 86400000) },
  },
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

listingSchema.index({ createdAt: -1 });
listingSchema.index({ category: 1, createdAt: -1 });
listingSchema.index({ 'location.countryCode': 1, createdAt: -1 });

export const Listing = mongoose.model('Listing', listingSchema);

const bookingSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
  renterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  days: { type: Number, required: true, min: 1 },
  totalPrice: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, enum: CURRENCY_CODES },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'],
    default: 'pending',
    index: true,
  },
  createdAt: { type: Date, default: Date.now },
});

bookingSchema.index({ listingId: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renterId: 1, createdAt: -1 });
bookingSchema.index({ ownerId: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);

const reviewSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, minlength: 4, maxlength: 600 },
  createdAt: { type: Date, default: Date.now },
});

reviewSchema.index({ targetUserId: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
