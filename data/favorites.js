import { users, listings } from '../config/mongoCollections.js';
import { getListingById } from './listings.js';
import { oid, fail, publicListing, visible } from './interactionHelpers.js';
export async function getFavorites(userId) {
  const user = await (await users()).findOne({ _id: oid(userId) });
  if (!user) throw fail('User not found.', 404);
  const ids = (user.favorites || []).map(id => oid(id.toString()));
  return (await (await listings()).find({ ...visible, _id: { $in: ids } }).toArray()).map(publicListing);
}
export async function setFavorite(userId, listingId, saved) {
  const id = oid(listingId);
  if (saved) {
    let listing;
    try { listing = await getListingById(listingId); } catch (e) { if (e instanceof Error) throw e; throw fail('Listing not found.', 404); }
    if (listing.status === 'Canceled') throw fail('Listing not found.', 404);
  }
  const result = await (await users()).updateOne({ _id: oid(userId) }, saved ? { $addToSet: { favorites: id } } : { $pull: { favorites: { $in: [id, id.toString()] } } });
  if (!result.matchedCount) throw fail('User not found.', 404);
  // Recheck after the write so a concurrent delist cannot leave a stale favorite.
  if (saved && !await (await listings()).findOne({ _id: id, ...visible })) {
    await removeListingFromAllFavorites(listingId);
    throw fail('Listing no longer available.', 404);
  }
  return { saved };
}
export async function removeListingFromAllFavorites(listingId) {
  const id = oid(listingId);
  return (await users()).updateMany({}, { $pull: { favorites: { $in: [id, id.toString()] } } });
}
