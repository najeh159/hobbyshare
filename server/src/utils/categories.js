import { CATEGORIES } from '../constants.js';
import { CategoryRequest } from '../models/index.js';

export function normalizeCategoryName(value = '') {
  return String(value).trim().replace(/\s+/g, ' ');
}

export function categoryKey(value = '') {
  return normalizeCategoryName(value).toLowerCase();
}

/**
 * The picker and filters combine the built-in categories with every approved
 * member request. Approval is the only way a new category becomes available.
 */
export async function getAvailableCategories() {
  const approved = await CategoryRequest.find({ status: 'approved' })
    .select('name reviewedAt createdAt')
    .sort({ reviewedAt: 1, createdAt: 1 })
    .lean();

  const seen = new Set(CATEGORIES.map(categoryKey));
  const custom = [];
  for (const request of approved) {
    const name = normalizeCategoryName(request.name);
    const key = categoryKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    custom.push(name);
  }

  return [...CATEGORIES, ...custom];
}

export async function findAvailableCategory(value) {
  const key = categoryKey(value);
  if (!key) return null;
  const categories = await getAvailableCategories();
  return categories.find((category) => categoryKey(category) === key) || null;
}

export async function isCategoryAvailable(value) {
  return Boolean(await findAvailableCategory(value));
}
