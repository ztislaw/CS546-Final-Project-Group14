import { ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';
import { conversations } from '../config/mongoCollections.js';
import { getListingById } from './listings.js';
import { oid, fail, messageText } from './interactionHelpers.js';
const participant = (userId) => ({ $or: [{ buyerId: oid(userId) }, { sellerId: oid(userId) }] });
export async function getInbox(userId) {
  return (await conversations()).find(participant(userId)).sort({ updatedAt: -1, _id: 1 }).toArray();
}
export async function getConversation(id, userId) {
  const thread = await (await conversations()).findOne({ _id: oid(id), ...participant(userId) });
  if (!thread) throw fail('Conversation not found or access denied.', 404);
  return thread;
}
export async function createConversation(listingId, buyerId) {
  const buyer = oid(buyerId), listingKey = oid(listingId);
  let listing;
  try { listing = await getListingById(listingId); } catch (e) { if (e instanceof Error) throw e; throw fail('Listing not found.', 404); }
  if (listing.sellerId.equals(buyer)) throw fail('You cannot message yourself.');
  const col = await conversations();
  const existing = await col.findOne({ listingId: listingKey, buyerId: buyer });
  if (existing) return existing;
  if (!['Available', 'Pending'].includes(listing.status)) throw fail('New conversations require an Available or Pending listing.');
  // Deterministic primary key enforces one thread per listing and buyer, including concurrent requests.
  const _id = oid(createHash('sha256').update(`${listingKey}:${buyer}`).digest('hex').slice(0, 24));
  const now = new Date();
  try {
    await col.updateOne({ _id }, { $setOnInsert: { listingId: listingKey, buyerId: buyer, sellerId: listing.sellerId, listingTitle: listing.title, messages: [], createdAt: now, updatedAt: now } }, { upsert: true });
  } catch (e) { if (e.code !== 11000) throw e; }
  return getConversation(_id.toString(), buyerId);
}
export async function sendMessage(id, userId, text) {
  text = messageText(text);
  const senderId = oid(userId);
  const message = { _id: new ObjectId(), senderId, text, createdAt: new Date() };
  const result = await (await conversations()).updateOne({ _id: oid(id), ...participant(userId) }, { $push: { messages: message }, $set: { updatedAt: message.createdAt } });
  if (!result.matchedCount) throw fail('Conversation not found or access denied.', 404);
  return message;
}
