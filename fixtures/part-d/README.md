# Part D — Browsing & Interaction (Ayush Kakkar)

Implements the existing `/`, `/favorites`, `/conversations`, and `/recently-viewed` stubs. Uses the existing verified-user middleware, Part B's `getListingById`, embedded `conversations.messages`, and ObjectIds in `users.favorites`. Part D never writes a listing status. A deterministic conversation ObjectId derived from listing/buyer IDs prevents duplicate threads on concurrent creates without requiring a migration; existing threads are found and reused first.

Browse shows Available, Pending, and Reserved; keyword search is literal and case-insensitive. Prices range from 0 to 10,000 with up to two decimal places. Valid and invalid scalar filter values stay in the form; invalid ranges return HTTP 400. Favorites and recent history show current statuses (including Sold), excluding Canceled and missing listings. Recently viewed is a deduplicated, newest-first, 20-ID list in localStorage, keyed `stevens-marketplace-recently-viewed`. The history endpoint validates all IDs and rejects arrays over 20. Clearing history also prevents a delayed response from repopulating the page.

Authenticated, verified participants alone can read/post threads. The server derives sender/seller identities. New threads require Available or Pending listings and a different buyer/seller. Reopening an existing thread and continuing messages works after reservation; client-supplied seller/sender fields are ignored. Messages have a raw-input limit of 1,000 characters and cannot be whitespace-only. AJAX errors use aria-live regions; DOM insertions use textContent.

## Automated checks actually run

Install the repository dependencies, then use Node 22.3+ with experimental module mocking (verified here on Node 26.8.2):

```sh
node --experimental-test-module-mocks --test fixtures/part-d/*.test.js
```

12 checks pass. These are isolated checks, **not** a claim of live MongoDB/browser end-to-end coverage. A test-only collection substitute implements the Mongo operations used by Part D; real routes and middleware execute against lightweight request/response doubles without sockets. Client tests execute the actual script in a VM with a small DOM/localStorage/fetch substitute. Handlebars templates render using the real engine.

Coverage:

- Combined keyword/category/price filters, literal regex metacharacters, sorting, empty results, invalid query types/ranges, and preserving invalid range inputs.
- Repeat-safe favorite add/remove; Reserved/Sold display; exclusion of Canceled; all-user cleanup.
- Pending browse/filter/sort and fresh thread creation through the existing routes; verified nonowner detail-page messaging button.
- Thread reuse and concurrent create calls; actual listing seller; self-message/status restrictions; participant checks; session-derived sender; continued messages after reservation; blank/1,001-character rejection and 1,000-character acceptance.
- Guest/unverified checks on every protected route and nonparticipant read/post denials.
- History cap, deduplication, order, current status, missing/delisted exclusions, clear, and an in-flight clear race.
- Client price/message validation, successful AJAX posting without reload, safe insertion of markup as text, error display, and retaining failed drafts.
- Rendering browse/favorites/inbox/thread/detail templates and escaping untrusted content.
- Running the interaction seed with existing fixture IDs and verifying listing statuses remain unchanged.

Also ran `git diff --check` and JavaScript syntax checks. `npm test` is still the repository's placeholder and is not reported as passing.

`npm start` was attempted: this execution environment rejects binding port 3000 with `listen EPERM: operation not permitted 0.0.0.0:3000`. A separate disposable mongod was attempted on port 27028, but also failed to bind (`setup bind :: caused by :: Operation not permitted`). No master seed or database drop was run; no shared data was touched. Live UI, HTTP-session, and native MongoDB verification remain to be performed locally.

## Disposable local demo

The master seed **drops its configured database**. Do not run `npm run seed` against shared or valuable data. The explicit preload below overrides the existing configuration only for the demo process and refuses nonlocal hosts and database names outside the disposable demo namespace.

In a separate terminal start a disposable MongoDB instance (create the empty directory first):

```sh
mkdir -p /tmp/stevens-part-d-demo
mongod --dbpath /tmp/stevens-part-d-demo --port 27028 --bind_ip 127.0.0.1
```

From the repository root in another terminal, explicitly opt into the disposable database, seed it, and run the app with the same preload:

```sh
export PART_D_DISPOSABLE=1
export PART_D_DATABASE=stevens_marketplace_part_d_demo
export PART_D_MONGO_URL=mongodb://127.0.0.1:27028/
node --import ./fixtures/part-d/disposable-db.js seed/seed.js
NODE_OPTIONS='--import=./fixtures/part-d/disposable-db.js' npm start
```

Keep this terminal's variables/preload confined to the demo. Production configuration files remain unchanged. The preload itself neither connects nor drops data. Only the explicitly invoked master seed performs the drop. No test/seed route bypasses auth.

`seed/interactions.seed.js` uses the seeded user/listing IDs. It saves the first three textbooks for Diana, creates Diana's thread on Alice's Calculus Textbook, and adds one buyer message plus one seller reply. Users: `diana@stevens.edu` (buyer), `alice@stevens.edu` (seller), `evan@stevens.edu` (nonparticipant), and `unverified@stevens.edu`; password `Password1!`. Other existing seed accounts are unchanged. The fixture is registered after user/listing seeds. It does not change listing statuses.

## Short demo checklist

1. Browse as a guest: combine `TEXTBOOK`, Textbooks, min 40/max 65, and price-desc. Check selected values persist, reset works, min > max is rejected, and an unmatched title gives an empty state. Resize to a narrow viewport.
2. Log in as Diana: open Calculus Textbook, toggle Save/Remove repeatedly, refresh, and inspect Favorites. Remove a favorite there. As the seller, delete a saved disposable listing and verify it disappears for every buyer.
3. Open Diana's seeded conversation; exchange messages as Diana/Alice in separate browser profiles. Check whitespace, 1,000 characters, and 1,001 characters (server request as well as textarea). Insert literal `<script>alert(1)</script>` and verify it displays as text. Sending stays on the thread page.
4. Try that thread URL and message POST as Evan: access denied. Check Favorites and Messages as a guest and unverified account. Tampered sender/seller fields must not grant access or spoof a sender.
5. Visit A → B → A: history should show A then B once each. Refresh to get current statuses; missing/delisted items disappear. Clear History, reload, and confirm it stays empty.
6. On the current full seed, search for the Pending Stevens Hoodie and start a fresh chat as Diana (Alice is its seller and Bob is its purchase requester). Reserve another disposable listing through Part C: browse must show its Reserved badge; new buyers cannot start a thread, existing participants can continue. Sold hides from browse but remains in favorites/history. Cancel/delist hides from all three. These status cases are covered in isolated fixtures; no Part D handler writes statuses.

The current GitHub main includes Part C's transaction workflow and seed. Its seed leaves Algorithms Textbook Reserved, Physics Textbook Sold, and Stevens Hoodie Pending. The Part D seed then saves the first three textbooks for Diana and creates her Calculus chat with Alice. See the root README's Part D walkthrough for the current account-specific demo. These source fixtures were inspected; live native MongoDB/browser checks remain blocked by the environment. No teammate transaction or account/review implementation is changed here.

## Changed files

- Data: `data/browse.js`, `data/favorites.js`, `data/conversations.js`, `data/interactionHelpers.js`.
- Routes: `routes/browse.js`, `routes/favorites.js`, `routes/conversations.js`.
- Views: `views/browse.handlebars`, `views/favorites.handlebars`, `views/inbox.handlebars`, `views/conversation.handlebars`; partials `interactionPanel`, `partDCard`, `partDHistory`.
- Client assets: `public/js/part-d.js`, `public/css/part-d.css`.
- Minimal shared edits: `views/layouts/main.handlebars` loads those two assets; `seed/seed.js` registers `seedInteractions`. The preexisting listing detail hook loads `interactionPanel` without changing Part B's route/template.
- Demo fixtures/checks: `seed/interactions.seed.js` and `fixtures/part-d/`.
