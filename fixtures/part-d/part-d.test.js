import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { memoryCollection } from './memoryCollections.js';
import path from 'node:path';
import { Readable } from 'node:stream';
import { create } from 'express-handlebars';
const ids = Array.from({ length: 12 }, () => new ObjectId());
const [buyer, seller, outsider] = ids;
const users = memoryCollection([buyer, seller, outsider].map(_id => ({ _id, favorites: [] })));
const makeListing = (i, status, title, price, category = 'Textbooks') => ({ _id: ids[i], sellerId: seller, status, title, price, category, createdAt: new Date(2026, 0, i), imageUrl: '/public/images/seed/textbook.jpg' });
const listings = memoryCollection([
  makeListing(3, 'Available', 'Calculus Textbook', 45), makeListing(4, 'Reserved', 'Algorithms Textbook', 60),
  makeListing(5, 'Sold', 'Sold Textbook', 12), makeListing(6, 'Canceled', 'Deleted Textbook', 10),
  makeListing(7, 'Available', 'Mouse', 15, 'Electronics'), makeListing(8, 'Available', 'Literal .* Title', 30),
  makeListing(10, 'Pending', 'Stevens Hoodie (Size M)', 22, 'Clothing'),
]);
const conversations = memoryCollection();
mock.module('../../config/mongoCollections.js', { namedExports: { users: async () => users, listings: async () => listings, conversations: async () => conversations, transactions: async () => memoryCollection() } });
const browse = await import('../../data/browse.js');
const favorites = await import('../../data/favorites.js');
const messages = await import('../../data/conversations.js');
const browseRouter = (await import('../../routes/browse.js')).default;
const favoritesRouter = (await import('../../routes/favorites.js')).default;
const conversationsRouter = (await import('../../routes/conversations.js')).default;
const id = n => ids[n].toString();
const verified = { _id: id(0), verified: true };
// Exercise real Express router stacks without opening a network socket.
async function request(router, method, url, { user, body = {}, json = true } = {}) {
  const req = Readable.from([]);
  Object.assign(req, { method, url, headers: { accept: json ? 'application/json' : 'text/html', ...(json ? { 'content-type': 'application/json' } : {}) }, body, session: { user } });
  req.is = type => json && type === 'application/json';
  req.accepts = () => json ? 'json' : 'html';
  req.query = Object.fromEntries(new URL(url, 'http://localhost').searchParams);
  return new Promise((resolve, reject) => {
    const res = { locals: {}, statusCode: 200, setHeader() {}, getHeader() {}, end() {}, status(code) { this.statusCode = code; return this; }, json(body) { resolve({ status: this.statusCode, body }); return this; }, render(view, body) { resolve({ status: this.statusCode, view, body }); return this; }, redirect(url) { resolve({ status: 302, url }); return this; } };
    router.handle(req, res, reject);
  });
}
test('combined filters, case-insensitive literal search, active statuses, stable price/date sorting', async () => {
  const result = await browse.browseListings({ q: 'TEXTBOOK', category: 'Textbooks', min: '40', max: '65', sort: 'price-desc' });
  assert.deepEqual(result.map(l => l.status), ['Reserved', 'Available']);
  assert.equal((await browse.browseListings({ q: '.*' })).length, 1);
  assert.deepEqual((await browse.browseListings({ sort: 'oldest' })).map(l => l._id), [id(3), id(4), id(7), id(8), id(10)]);
  assert.deepEqual(await browse.browseListings({ q: 'not present' }), []);
  for (const query of [{ min: '60', max: '5' }, { q: {} }, { category: 'Fake' }, { min: '-1' }, { max: '1.001' }, { sort: 'hack' }, { q: 'x'.repeat(101) }]) assert.throws(() => browse.validateFilters(query));
});
test('favorites repeat safely, show Sold/Reserved, exclude delisted, cleanup all users', async () => {
  await favorites.setFavorite(id(0), id(3), true); await favorites.setFavorite(id(0), id(3), true);
  assert.equal((await favorites.getFavorites(id(0))).length, 1);
  await favorites.setFavorite(id(0), id(4), true); await favorites.setFavorite(id(0), id(5), true);
  assert.deepEqual((await favorites.getFavorites(id(0))).map(l => l.status), ['Available', 'Reserved', 'Sold']);
  await assert.rejects(favorites.setFavorite(id(0), id(6), true), { status: 404 });
  await favorites.setFavorite(id(0), id(3), false); await favorites.setFavorite(id(0), id(3), false);
  await favorites.setFavorite(id(2), id(4), true);
  await favorites.removeListingFromAllFavorites(id(4));
  assert.equal((await favorites.getFavorites(id(2))).length, 0);
  listings.docs[2].status = 'Canceled';
  assert.equal((await favorites.getFavorites(id(0))).length, 0);
  listings.docs[2].status = 'Sold';
});
test('private threads, real seller/session sender, reuse, status restrictions, message validation', async () => {
  const thread = await messages.createConversation(id(3), id(0));
  assert.equal(thread.sellerId.toString(), id(1));
  const concurrent = await Promise.all(Array.from({ length: 5 }, () => messages.createConversation(id(3), id(0))));
  assert.ok(concurrent.every(t => t._id.equals(thread._id))); assert.equal(conversations.docs.length, 1);
  for (const n of [4, 5, 6]) await assert.rejects(messages.createConversation(id(n), id(2)), { status: 400 });
  await assert.rejects(messages.createConversation(id(3), id(1)), { status: 400 });
  await assert.rejects(messages.getConversation(thread._id.toString(), id(2)), { status: 404 });
  await assert.rejects(messages.sendMessage(thread._id.toString(), id(2), 'intruder'), { status: 404 });
  listings.docs[0].status = 'Reserved';
  assert.equal((await messages.createConversation(id(3), id(0)))._id.toString(), thread._id.toString());
  const sent = await messages.sendMessage(thread._id.toString(), id(0), '<script>alert(1)</script>');
  assert.equal(sent.senderId.toString(), id(0));
  await messages.sendMessage(thread._id.toString(), id(1), 'x'.repeat(1000));
  for (const text of ['', '  ', 'x'.repeat(1001), {}]) await assert.rejects(messages.sendMessage(thread._id.toString(), id(0), text), { status: 400 });
  assert.equal((await messages.getInbox(id(2))).length, 0);
  assert.equal((await messages.getInbox(id(1))).length, 1);
  assert.equal(listings.docs[0].status, 'Reserved');
});
test('recent history validates IDs/cap, preserves order and current status, omits missing/delisted', async () => {
  const result = await browse.recentlyViewed([id(5), id(3), id(5), id(6), id(9)]);
  assert.deepEqual(result.map(l => l.status), ['Sold', 'Reserved']);
  assert.deepEqual(await browse.recentlyViewed([]), []);
  for (const value of [null, {}, ['bad'], Array(21).fill(id(3)), [5]]) await assert.rejects(browse.recentlyViewed(value), { status: 400 });
});
test('routes deny guest/unverified and nonparticipants; derive message sender and reject invalid AJAX', async () => {
  for (const [router, method, path] of [[favoritesRouter, 'GET', '/'], [favoritesRouter, 'POST', `/${id(3)}`], [favoritesRouter, 'DELETE', `/${id(3)}`], [conversationsRouter, 'GET', '/'], [conversationsRouter, 'POST', '/'], [conversationsRouter, 'GET', `/${id(10)}`], [conversationsRouter, 'POST', `/${id(10)}/messages`]]) {
    assert.equal((await request(router, method, path)).status, 401);
    assert.equal((await request(router, method, path, { user: { ...verified, verified: false } })).status, 403);
  }
  assert.equal((await request(favoritesRouter, 'GET', '/', { json: false })).url, '/login');
  const thread = conversations.docs[0], path = `/${thread._id}`;
  assert.equal((await request(conversationsRouter, 'GET', path, { user: { _id: id(2), verified: true } })).status, 404);
  assert.equal((await request(conversationsRouter, 'POST', `${path}/messages`, { user: verified, body: { text: '   ' } })).status, 400);
  const sent = await request(conversationsRouter, 'POST', `${path}/messages`, { user: verified, body: { text: 'hello', senderId: id(2) } });
  assert.equal(sent.body.message.senderId.toString(), id(0));
  const home = await request(browseRouter, 'GET', '/?q=Textbook&min=40&max=65');
  assert.equal(home.view, 'browse'); assert.equal(home.body.filters.min, '40');
  const invalidRange = await request(browseRouter, 'GET', '/?min=50&max=10');
  assert.equal(invalidRange.status, 400); assert.equal(invalidRange.body.filters.min, '50');
  assert.match(invalidRange.body.error, /Minimum/);
  assert.equal((await request(browseRouter, 'POST', '/recently-viewed', { body: { ids: ['bad'] } })).status, 400);
});
test('Handlebars templates render and escape untrusted text', async () => {
  const hbs = create({ defaultLayout: 'main', layoutsDir: path.resolve('views/layouts'), partialsDir: path.resolve('views/partials') });
  const context = { title: 'Test', listings: [{ _id: id(3), title: '<script>bad()</script>', status: 'Reserved', price: '12.00' }], filters: {}, thread: { _id: id(10), messages: [{ text: '<img onerror=bad()>', senderId: id(0) }] }, listing: { _id: id(3) }, verified: true };
  for (const view of ['browse', 'favorites', 'inbox', 'conversation', 'listingDetail']) {
    const html = await hbs.renderView(path.resolve(`views/${view}.handlebars`), context);
    assert.ok(html.includes('/public/js/part-d.js'));
    assert.ok(!html.includes('<script>bad()'));
    assert.ok(!html.includes('<img onerror=bad()>'));
  }
});
test('demo interactions use existing seeded IDs without changing listing statuses', async () => {
  const { seedInteractions } = await import('../../seed/interactions.seed.js');
  users.docs.push({ _id: ids[11], favorites: [] });
  const available = [listings.docs[4], listings.docs[5], listings.docs[0]];
  const before = listings.docs.map(l => l.status);
  const result = await seedInteractions([{ _id: buyer }, { _id: seller }, { _id: outsider }, { _id: ids[11] }], available);
  assert.equal(result.buyerId, id(11));
  assert.equal(result.favorites.length, 3);
  const thread = await messages.getConversation(result.threadId, id(11));
  assert.equal(thread.messages.length, 2);
  assert.equal(thread.listingId.toString(), available[0]._id.toString());
  assert.deepEqual(listings.docs.map(l => l.status), before);
});

test('Pending listings browse/filter/sort and start private chats through the existing routes', async () => {
  const home = await request(browseRouter, 'GET', '/?q=textbook&category=Textbooks&min=40&max=65&sort=price-asc');
  assert.equal(home.status, 200);
  assert.deepEqual(home.body.listings.map(l => [l.title, l.price]), [['Calculus Textbook', '45.00'], ['Algorithms Textbook', '60.00']]);
  const pending = await request(browseRouter, 'GET', '/?q=HOODIE&category=Clothing&min=20&max=25&sort=price-asc');
  assert.deepEqual(pending.body.listings.map(l => l.status), ['Pending']);
  assert.ok(!conversations.docs.some(t => t.listingId.equals(ids[10])));
  const result = await request(conversationsRouter, 'POST', '/', { user: verified, body: { listingId: id(10), sellerId: id(2), buyerId: id(2) } });
  assert.equal(result.status, 200);
  const thread = await messages.getConversation(result.body.id, id(0));
  assert.equal(thread.buyerId.toString(), id(0));
  assert.equal(thread.sellerId.toString(), id(1));
  const again = await request(conversationsRouter, 'POST', '/', { user: verified, body: { listingId: id(10) } });
  assert.equal(again.body.id, result.body.id);
  await assert.rejects(messages.createConversation(id(10), id(1)), { status: 400 });
  await assert.rejects(messages.getConversation(result.body.id, id(2)), { status: 404 });
  const sent = await request(conversationsRouter, 'POST', `/${result.body.id}/messages`, { user: verified, body: { text: 'Interested in the hoodie', senderId: id(2) } });
  assert.equal(sent.body.message.senderId.toString(), id(0));
  const hbs = create({ defaultLayout: 'main', layoutsDir: path.resolve('views/layouts'), partialsDir: path.resolve('views/partials') });
  const html = await hbs.renderView(path.resolve('views/listingDetail.handlebars'), { title: 'Hoodie', verified: true, listing: pending.body.listings[0], isOwner: false });
  assert.match(html, /data-message-seller/);
  assert.equal(listings.docs.find(l => l._id.equals(ids[10])).status, 'Pending');
});
