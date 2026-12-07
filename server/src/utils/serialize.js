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
    createdAt: u.createdAt,
    ...extra,
  };
}

export function serializeListing(doc) {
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
    featured: Boolean(l.featured),
    createdAt: l.createdAt,
  };
}

export function serializeBooking(doc, { hasReview = false } = {}) {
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
    createdAt: r.createdAt,
    author: author ? ownerSummary(author) : undefined,
  };
}
