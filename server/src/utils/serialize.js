import { defaultAdminPermissions } from '../constants.js';

function adminPermissionMap(u) {
  const raw = u?.adminPermissions?.toObject ? u.adminPermissions.toObject() : u?.adminPermissions;
  return { ...defaultAdminPermissions(), ...(raw || {}) };
}

/** Serializes a Mongoose user document or lean object for the current user. */
export function serializeSelf(user) {
  const u = user?.toObject ? user.toObject() : user;
  if (!u) return null;
  return {
    id: String(u._id ?? u.id),
    name: u.name,
    email: u.email,
    avatar: u.avatar || '',
    bio: u.bio || '',
    phone: u.phone || '',
    location: u.location || {},
    preferredCurrency: u.preferredCurrency || 'EUR',
    emailNotifications: u.emailNotifications !== false,
    emailVerified: Boolean(u.emailVerified),
    emailVerifiedAt: u.emailVerifiedAt || null,
    role: u.role || 'user',
    adminPermissions: adminPermissionMap(u),
    adminGrantedAt: u.adminGrantedAt || null,
    createdAt: u.createdAt,
  };
}

/** Public-safe user summary. */
export function ownerSummary(user) {
  const u = user?.toObject ? user.toObject() : user;
  if (!u) return null;
  return {
    id: String(u._id ?? u.id),
    name: u.name,
    avatar: u.avatar || '',
    location: u.location || {},
    emailVerified: Boolean(u.emailVerified),
    createdAt: u.createdAt,
  };
}

export function serializePublicProfile(user, extra = {}) {
  const u = user?.toObject ? user.toObject() : user;
  return {
    id: String(u._id ?? u.id),
    name: u.name,
    avatar: u.avatar || '',
    bio: u.bio || '',
    location: u.location || {},
    emailVerified: Boolean(u.emailVerified),
    createdAt: u.createdAt,
    ...extra,
  };
}

const dateOnly = (value) =>
  value ? new Date(value).toISOString().slice(0, 10) : null;

/** Mongoose Maps serialise to Map objects; lean documents use plain objects. */
function mapToObject(value) {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value);
  if (typeof value.toObject === 'function') return mapToObject(value.toObject());
  return { ...value };
}

function serializeChecklist(value) {
  const entries = mapToObject(value);
  return Object.fromEntries(
    Object.entries(entries)
      .filter(([, at]) => Boolean(at))
      .map(([key, at]) => [key, new Date(at).toISOString()])
  );
}

export function serializeListing(doc, { includePrivate = false } = {}) {
  const l = doc?.toObject ? doc.toObject() : doc;
  if (!l) return null;
  const ownerSource = l.owner || (l.ownerId && typeof l.ownerId === 'object' ? l.ownerId : null);
  return {
    id: String(l._id ?? l.id),
    ownerId: String(ownerSource?._id ?? l.ownerId),
    owner: ownerSource ? ownerSummary(ownerSource) : undefined,
    title: l.title,
    description: l.description,
    category: l.category,
    dailyPrice: l.dailyPrice,
    currency: l.currency,
    images: l.images || [],
    location: l.location || {},
    condition: l.condition,
    availability: {
      from: l.availability?.from ? new Date(l.availability.from).toISOString().slice(0, 10) : null,
      to: l.availability?.to ? new Date(l.availability.to).toISOString().slice(0, 10) : null,
    },
    blockedRanges: (l.blockedRanges || []).map((range) => ({
      startDate: dateOnly(range.startDate),
      endDate: dateOnly(range.endDate),
      ...(includePrivate ? { note: range.note || '' } : {}),
    })),
    status: l.status || 'active',
    hidden: Boolean(l.hidden),
    hiddenReason: l.hiddenReason || '',
    views: l.views || 0,
    favoriteCount: l.favoriteCount || 0,
    isFavorite: Boolean(l.isFavorite),
    featured: Boolean(l.featured),
    createdAt: l.createdAt,
  };
}

export function serializeBooking(
  doc,
  { hasReview = false, messageCount = 0, unreadMessages = 0 } = {}
) {
  const b = doc?.toObject ? doc.toObject() : doc;
  if (!b) return null;
  const listing = b.listingId && typeof b.listingId === 'object' ? b.listingId : null;
  const renter = b.renterId && typeof b.renterId === 'object' ? b.renterId : null;
  const owner = b.ownerId && typeof b.ownerId === 'object' ? b.ownerId : null;
  return {
    id: String(b._id ?? b.id),
    status: b.status,
    startDate: new Date(b.startDate).toISOString().slice(0, 10),
    endDate: new Date(b.endDate).toISOString().slice(0, 10),
    days: b.days,
    totalPrice: b.totalPrice,
    currency: b.currency,
    createdAt: b.createdAt,
    hasReview,
    messageCount,
    unreadMessages,
    handover: {
      owner: serializeChecklist(b.handover?.owner),
      renter: serializeChecklist(b.handover?.renter),
      updatedAt: b.handover?.updatedAt || null,
    },
    pickupReminderSentAt: b.pickupReminderSentAt || null,
    returnReminderSentAt: b.returnReminderSentAt || null,
    listing: listing
      ? {
          id: String(listing._id),
          title: listing.title,
          image: listing.images?.[0] || '',
          location: listing.location || {},
          dailyPrice: listing.dailyPrice,
          currency: listing.currency,
        }
      : null,
    renter: renter ? ownerSummary(renter) : null,
    owner: owner ? ownerSummary(owner) : null,
  };
}

export function serializeReview(doc) {
  const r = doc?.toObject ? doc.toObject() : doc;
  if (!r) return null;
  const author = r.authorId && typeof r.authorId === 'object' ? r.authorId : null;
  return {
    id: String(r._id ?? r.id),
    rating: r.rating,
    comment: r.comment,
    authorRole: r.authorRole || 'renter',
    createdAt: r.createdAt,
    author: author ? ownerSummary(author) : undefined,
  };
}

export function serializeNotification(doc) {
  const n = doc?.toObject ? doc.toObject() : doc;
  if (!n) return null;
  return {
    id: String(n._id ?? n.id),
    type: n.type,
    title: n.title,
    body: n.body || '',
    link: n.link || '',
    read: Boolean(n.readAt),
    readAt: n.readAt || null,
    createdAt: n.createdAt,
  };
}

export function serializeMessage(doc) {
  const m = doc?.toObject ? doc.toObject() : doc;
  if (!m) return null;
  const sender = m.senderId && typeof m.senderId === 'object' ? m.senderId : null;
  return {
    id: String(m._id ?? m.id),
    body: m.body,
    createdAt: m.createdAt,
    readAt: m.readAt || null,
    sender: sender ? ownerSummary(sender) : undefined,
  };
}

export function serializeReport(doc) {
  const r = doc?.toObject ? doc.toObject() : doc;
  if (!r) return null;
  const reporter = r.reporterId && typeof r.reporterId === 'object' ? r.reporterId : null;
  return {
    id: String(r._id ?? r.id),
    targetType: r.targetType,
    targetId: String(r.targetId),
    reason: r.reason,
    details: r.details || '',
    status: r.status,
    resolutionNote: r.resolutionNote || '',
    createdAt: r.createdAt,
    resolvedAt: r.resolvedAt || null,
    reporter: reporter ? ownerSummary(reporter) : undefined,
  };
}

export function serializeCategoryRequest(doc) {
  const r = doc?.toObject ? doc.toObject() : doc;
  if (!r) return null;
  const requester =
    r.requestedBy && typeof r.requestedBy === 'object' ? r.requestedBy : null;
  const reviewer =
    r.reviewedBy && typeof r.reviewedBy === 'object' ? r.reviewedBy : null;

  return {
    id: String(r._id ?? r.id),
    name: r.name,
    note: r.note || '',
    status: r.status,
    requester: requester
      ? {
          id: String(requester._id ?? requester.id),
          name: requester.name,
          email: requester.email || '',
          avatar: requester.avatar || '',
        }
      : { id: String(r.requestedBy || '') },
    reviewer: reviewer
      ? { id: String(reviewer._id ?? reviewer.id), name: reviewer.name }
      : null,
    resolutionNote: r.resolutionNote || '',
    reviewedAt: r.reviewedAt || null,
    createdAt: r.createdAt,
  };
}
