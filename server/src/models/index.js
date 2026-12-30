import mongoose from 'mongoose';
import {
  CATEGORY_REQUEST_STATUSES,
  CONDITIONS,
  CURRENCY_CODES,
  LISTING_STATUSES,
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  ROLES,
} from '../constants.js';

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    countryCode: { type: String, trim: true, uppercase: true, default: '' },
  },
  { _id: false }
);

const blockedRangeSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 120, default: '' },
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
  role: { type: String, enum: ROLES, default: 'user', index: true },
  adminPermissions: {
    stats: { type: Boolean, default: true },
    reports: { type: Boolean, default: true },
    members: { type: Boolean, default: true },
    categories: { type: Boolean, default: true },
    emails: { type: Boolean, default: true },
  },
  adminGrantedAt: { type: Date, default: null },
  adminGrantedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  avatar: { type: String, default: '' },
  location: { type: locationSchema, default: () => ({}) },
  bio: { type: String, default: '', maxlength: 500 },
  phone: { type: String, default: '' },
  preferredCurrency: { type: String, enum: [...CURRENCY_CODES, 'TND'], default: 'EUR' },
  emailNotifications: { type: Boolean, default: true },
  emailVerified: { type: Boolean, default: false, index: true },
  emailVerifiedAt: { type: Date, default: null },
  emailVerificationTokenHash: { type: String, default: null, select: false },
  emailVerificationExpiresAt: { type: Date, default: null, select: false },
  passwordResetTokenHash: { type: String, default: null, select: false },
  passwordResetExpiresAt: { type: Date, default: null, select: false },
  // Bumped on password reset so outstanding session cookies are rejected.
  sessionValidAfter: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

export const User = mongoose.model('User', userSchema);

const listingSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 100 },
  description: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
  category: { type: String, required: true, trim: true, maxlength: 40, index: true },
  dailyPrice: { type: Number, required: true, min: 1, max: 100000 },
  currency: { type: String, required: true, enum: [...CURRENCY_CODES, 'TND'] },
  images: {
    type: [String],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 6,
      message: 'Please provide between 1 and 6 images.',
    },
  },
  location: {
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    countryCode: { type: String, required: true, trim: true, uppercase: true, index: true },
    coordinates: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
    },
  },
  condition: { type: String, required: true, enum: CONDITIONS },
  availability: {
    from: { type: Date, required: true, default: () => new Date() },
    to: { type: Date, required: true, default: () => new Date(Date.now() + 365 * 86400000) },
  },
  blockedRanges: { type: [blockedRangeSchema], default: [] },
  status: { type: String, enum: LISTING_STATUSES, default: 'active', index: true },
  hidden: { type: Boolean, default: false, index: true },
  hiddenReason: { type: String, default: '' },
  views: { type: Number, default: 0, min: 0 },
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

listingSchema.index({ createdAt: -1 });
listingSchema.index({ category: 1, createdAt: -1 });
listingSchema.index({ 'location.countryCode': 1, createdAt: -1 });
listingSchema.index({ status: 1, hidden: 1, createdAt: -1 });

export const Listing = mongoose.model('Listing', listingSchema);

const handoverSchema = new mongoose.Schema(
  {
    // Map of checklist item key -> timestamp when the item was ticked.
    owner: { type: Map, of: Date, default: () => new Map() },
    renter: { type: Map, of: Date, default: () => new Map() },
    updatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
  renterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  days: { type: Number, required: true, min: 1 },
  totalPrice: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, enum: [...CURRENCY_CODES, 'TND'] },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'],
    default: 'pending',
    index: true,
  },
  handover: { type: handoverSchema, default: () => ({}) },
  pickupReminderSentAt: { type: Date, default: null },
  returnReminderSentAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

bookingSchema.index({ listingId: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renterId: 1, createdAt: -1 });
bookingSchema.index({ ownerId: 1, createdAt: -1 });
bookingSchema.index({ status: 1, startDate: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);

const reviewSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // Renter reviews the owner; owner reviews the renter. One review per side.
  authorRole: { type: String, enum: ['renter', 'owner'], default: 'renter' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, minlength: 4, maxlength: 600 },
  createdAt: { type: Date, default: Date.now },
});

reviewSchema.index({ bookingId: 1, authorId: 1 }, { unique: true });
reviewSchema.index({ targetUserId: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);

const favoriteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
  createdAt: { type: Date, default: Date.now },
});

favoriteSchema.index({ userId: 1, listingId: 1 }, { unique: true });

export const Favorite = mongoose.model('Favorite', favoriteSchema);

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: {
    type: String,
    enum: ['booking', 'message', 'review', 'listing', 'system'],
    default: 'system',
  },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  body: { type: String, default: '', trim: true, maxlength: 400 },
  link: { type: String, default: '' },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);

const pushSubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  userAgent: { type: String, default: '', maxlength: 300 },
  lastUsedAt: { type: Date, default: null },
  failureCount: { type: Number, default: 0, min: 0 },
  createdAt: { type: Date, default: Date.now },
});

pushSubscriptionSchema.index({ userId: 1, createdAt: -1 });

export const PushSubscription = mongoose.model('PushSubscription', pushSubscriptionSchema);

const messageSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ bookingId: 1, createdAt: 1 });

export const Message = mongoose.model('Message', messageSchema);

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetType: { type: String, required: true, enum: REPORT_TARGET_TYPES },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  reason: { type: String, required: true, enum: REPORT_REASONS },
  details: { type: String, default: '', trim: true, maxlength: 600 },
  status: { type: String, enum: REPORT_STATUSES, default: 'open', index: true },
  resolutionNote: { type: String, default: '', trim: true, maxlength: 400 },
  resolvedAt: { type: Date, default: null },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  createdAt: { type: Date, default: Date.now },
});

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 });

export const Report = mongoose.model('Report', reportSchema);

const categoryRequestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  nameKey: { type: String, required: true, trim: true, lowercase: true, index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  note: { type: String, default: '', maxlength: 300 },
  status: { type: String, enum: CATEGORY_REQUEST_STATUSES, default: 'pending', index: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  resolutionNote: { type: String, default: '', maxlength: 300 },
  createdAt: { type: Date, default: Date.now, index: true },
});

categoryRequestSchema.index({ status: 1, createdAt: -1 });
categoryRequestSchema.index({ nameKey: 1, status: 1 });

export const CategoryRequest = mongoose.model('CategoryRequest', categoryRequestSchema);

const emailMessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  to: { type: String, required: true, lowercase: true, trim: true },
  subject: { type: String, required: true, trim: true, maxlength: 200 },
  text: { type: String, default: '' },
  html: { type: String, default: '' },
  type: { type: String, default: 'notification', index: true },
  status: {
    type: String,
    enum: ['sent', 'failed', 'skipped'],
    default: 'sent',
    index: true,
  },
  provider: { type: String, default: 'console', trim: true },
  providerId: { type: String, default: '', trim: true },
  error: { type: String, default: '', trim: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

emailMessageSchema.index({ createdAt: -1 });
emailMessageSchema.index({ status: 1, createdAt: -1 });

export const EmailMessage = mongoose.model('EmailMessage', emailMessageSchema);
