import { CATEGORIES } from '../constants.js';
import { CategoryRequest } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  categoryKey,
  getAvailableCategories,
  normalizeCategoryName,
} from '../utils/categories.js';
import { serializeCategoryRequest } from '../utils/serialize.js';

export const listCategories = asyncHandler(async (req, res) => {
  res.json({ categories: await getAvailableCategories() });
});

export const createCategoryRequest = asyncHandler(async (req, res) => {
  const name = normalizeCategoryName(req.body.name);
  const nameKey = categoryKey(name);

  if (CATEGORIES.some((category) => categoryKey(category) === nameKey)) {
    throw new ApiError(409, 'This category already exists.');
  }

  const existing = await CategoryRequest.findOne({
    nameKey,
    status: { $in: ['pending', 'approved'] },
  }).lean();

  if (existing) {
    throw new ApiError(
      409,
      existing.status === 'approved'
        ? 'This category already exists.'
        : 'This category is already awaiting review.'
    );
  }

  const request = await CategoryRequest.create({
    name,
    nameKey,
    requestedBy: req.user._id,
    note: req.body.note || '',
  });

  res.status(201).json({
    request: serializeCategoryRequest({ ...request.toObject(), requestedBy: req.user }),
  });
});

export const listMyCategoryRequests = asyncHandler(async (req, res) => {
  const requests = await CategoryRequest.find({ requestedBy: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  res.json({ requests: requests.map(serializeCategoryRequest) });
});
