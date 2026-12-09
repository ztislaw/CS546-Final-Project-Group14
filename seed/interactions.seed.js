import { getFavorites, setFavorite } from '../data/favorites.js';
import { createConversation, sendMessage } from '../data/conversations.js';
// Only call after existing user/listing seeds, against an explicitly disposable database.
export async function seedInteractions(users, listings) {
  const buyer = users[3]._id.toString();
  for (const listing of listings.slice(0, 3)) await setFavorite(buyer, listing._id.toString(), true);
  const thread = await createConversation(listings[0]._id.toString(), buyer);
  await sendMessage(thread._id.toString(), buyer, 'Hi! Is the textbook still available?');
  await sendMessage(thread._id.toString(), listings[0].sellerId.toString(), 'Yes, we can meet on campus.');
  return { buyerId: buyer, threadId: thread._id.toString(), favorites: await getFavorites(buyer) };
}
