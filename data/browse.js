import { listings } from '../config/mongoCollections.js';
import { CATEGORIES } from './listings.js';
import { fail, oid, publicListing, visible } from './interactionHelpers.js';
export const HISTORY_LIMIT = 20;
export function validateFilters(input = {}) {
  const clean = {};
  for (const name of ['q', 'category', 'min', 'max', 'sort']) {
    const value = input[name] ?? '';
    if (typeof value !== 'string') throw fail(`${name} must be a single value.`);
    clean[name] = value.trim();
  }
  if (clean.q.length > 100) throw fail('Search must be at most 100 characters.');
  if (clean.category && !CATEGORIES.includes(clean.category)) throw fail('Choose a valid category.');
  for (const name of ['min', 'max']) {
    if (clean[name] && (!/^\d+(\.\d{1,2})?$/.test(clean[name]) || !Number.isFinite(Number(clean[name])) || Number(clean[name]) > 10000)) throw fail('Prices must be between 0 and 10,000 with at most two decimal places.');
  }
  if (clean.min && clean.max && Number(clean.min) > Number(clean.max)) throw fail('Minimum price cannot exceed maximum price.');
  clean.sort ||= 'newest';
  if (!['newest', 'oldest', 'price-asc', 'price-desc'].includes(clean.sort)) throw fail('Choose a valid sort order.');
  return clean;
}
export async function browseListings(input) {
  const filters = validateFilters(input);
  const query = { status: { $in: ['Available', 'Pending', 'Reserved'] } };
  if (filters.q) query.title = { $regex: filters.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (filters.category) query.category = filters.category;
  if (filters.min || filters.max) {
    query.price = {};
    if (filters.min) query.price.$gte = Number(filters.min);
    if (filters.max) query.price.$lte = Number(filters.max);
  }
  const sort = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, 'price-asc': { price: 1 }, 'price-desc': { price: -1 } }[filters.sort];
  return (await (await listings()).find(query).sort({ ...sort, _id: 1 }).toArray()).map(publicListing);
}
export async function recentlyViewed(ids) {
  if (!Array.isArray(ids) || ids.length > HISTORY_LIMIT) throw fail('History must be an array of at most 20 listing IDs.');
  const unique = [...new Set(ids.map(id => oid(id).toHexString()))];
  const docs = await (await listings()).find({ ...visible, _id: { $in: unique.map(oid) } }).toArray();
  const byId = new Map(docs.map(doc => [doc._id.toString(), publicListing(doc)]));
  return unique.map(id => byId.get(id)).filter(Boolean);
}
