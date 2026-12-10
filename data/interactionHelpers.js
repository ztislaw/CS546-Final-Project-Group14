import { ObjectId } from 'mongodb';
import helpers from '../helpers.js';
export const fail = (message, status = 400) => Object.assign(new Error(message), { status });
export const oid = (value) => new ObjectId(helpers.checkId(value));
export const publicListing = (l) => ({ _id: l._id.toString(), title: l.title, price: Number(l.price).toFixed(2), category: l.category, status: l.status, imageUrl: l.imageUrl });
export const messageText = (value) => {
  if (typeof value !== 'string' || !value.trim() || value.length > 1000) throw fail('Message must contain 1–1,000 characters.');
  return value.trim();
};
export const visible = { status: { $ne: 'Canceled' } };
