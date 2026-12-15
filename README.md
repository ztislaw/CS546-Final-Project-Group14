

# Stevens Campus Marketplace

CS546 Final Project, Group 14. A marketplace where Stevens students
buy and sell used items.

| Part | Module | Owner |
|---|---|---|
| A | Accounts, Security & Reviews | Steven Tejada |
| B | Listings & Seller Management | Zhoutian Han |
| C | Transaction Workflow | Naima Sana |
| D | Browsing & Interaction | Ayush Kakkar |

## Setup

You need Node.js, and MongoDB running on `mongodb://localhost:27017`.

```bash
npm install
npm run seed
npm start
```

Then open http://localhost:3000.

`npm run seed` clears the `stevens_marketplace` database and fills it
with test data.

If there are no SMTP settings in a `.env` file, the email verification
link is printed in the terminal instead of being sent.

## Test accounts

All seed accounts use the password `Password1!`.

| Email | What it has |
|---|---|
| alice@stevens.edu | Seller: Available, Pending, Sold. Buyer: Reserved |
| bob@stevens.edu | Seller: Available, Reserved. Buyer: Pending, Completed |
| charlie@stevens.edu | Seller: Available, Sold, Canceled |
| diana@stevens.edu | Buyer: Completed |
| evan@stevens.edu | Buyer: Withdrawn request |
| fiona@stevens.edu | Buyer: Rejected request |
| unverified@stevens.edu | Not verified, can only browse |

## How to test each part

### Part A: Accounts, Security & Reviews (Steven Tejada)

1. Open **Log In** and submit empty or invalid inputs to see validation errors. Confirm that visiting a protected route like `/listings/new` while logged out redirects to `/login`.

2. Open **Register** in the header.
   - Enter a non-`@stevens.edu` email to see the domain error.
   - Enter an already registered email (such as `alice@stevens.edu`) to see the duplicate account error.
   - Test an invalid password or mismatched confirmation (passwords require at least 8 characters with uppercase, lowercase, a number, a special character, and no spaces).
   - Register a new `@stevens.edu` account.

3. Check your email (if SMTP is configured in `.env`) or the server terminal (console fallback) for the verification link.
   - Open an invalid link like `/verify?token=invalid` to see the verification error page.
   - Open the real verification link to verify the account, then log in using mixed casing (e.g., `ALICE@STEVENS.EDU`) to confirm case-insensitive login.
   - Confirm that visiting `/login` or `/register` while signed in redirects to `/`.

4. Click **Log Out**, then log in as `unverified@stevens.edu`.
   - Confirm the unverified banner appears at the top and protected pages (such as **Create Listing** or **Transactions**) redirect to `/resend-verification`.
   - Request a new verification link, then immediately submit again to see the 60-second cooldown error.

5. Log in as `diana@stevens.edu` and open Charlie's seller profile (via one of his listings).
   - Because Diana has an unreviewed `Completed` purchase from Charlie, the **Leave a Review** form appears.
   - Submit a rating and review text; confirm the new review card appears and the average rating updates without a page reload, and the form disappears.
   - Click **Edit** on your review to update the rating/text inline, then click **Delete** to remove it and watch the average rating update.

6. Log in as `bob@stevens.edu` and open Alice's seller profile (or click **My Profile** in the header).
   - Confirm Alice's seeded review from Bob displays with **Edit** and **Delete** buttons for Bob, while other users (and Alice viewing her own profile) cannot edit/delete it or leave a review without an unreviewed completed transaction.

### Part B: Listings & Seller Management (Zhoutian Han)

1. Log in as alice@stevens.edu and click **Create Listing**. Submit the
   empty form to see the errors. Then fill it in and add a photo:
   upload a file (JPG, PNG or WEBP, 5 MB max) or paste an image link.

2. Open **My Listings**. Listings are grouped by status. Each card
   links to what you can do with it: Edit (Available and Pending),
   Manage Requests (Pending), Transactions (Reserved), and Delete
   (everything except Sold).

3. Log in as bob@stevens.edu. His Reserved listing has no Edit button,
   and opening its `/edit` link directly shows an error.

4. Open any listing page. It shows the seller's email and rating, and
   a note that changes with the status.

5. Delete a listing on **My Listings**. After a refresh it is gone,
   and its page shows 404.

### Part C: Transaction Workflow (Naima Sana)
1. Log in as `diana@stevens.edu` and open an Available listing, such as **Wireless Mouse**. Submit the purchase request form with a message and pickup availability.
   - Try submitting empty fields to see different validation errors.
   - Submit a valid request and confirm the listing status and progress bar change from Available to Pending without a page reload.
   - Refresh and try submitting another request for the same listing to see the duplicate request error.

2. Open **My Requests** in the header.
   - Confirm the submitted request appears with its status, message, and pickup availability.
   - Click **Withdraw Request** and confirm the status changes to Withdrawn without a page reload.
   - Return to the listing and confirm its status is Available again if no other pending requests remain.

3. Log in as `alice@stevens.edu` and open **My Listings**. Find **Stevens Hoodie (Size M)** and click **Manage Requests**.
   - Review Bob's seeded pending request.
   - Click **Accept Request** and confirm the listing becomes Reserved and the request becomes Accepted.
   - If multiple pending requests exist, confirm the remaining requests are automatically rejected.
   - Confirm the Reserved listing no longer accepts new purchase requests.

4. Log in as `bob@stevens.edu` and open **Transactions**.
   - Switch between the **Buying** and **Selling** tabs and filter transactions by All, Reserved, Completed, and Canceled.
   - Under Selling, find the reserved **Algorithms Textbook** transaction and click **Complete Sale**.
   - Confirm the transaction becomes Completed without a page reload and the listing becomes Sold.
   - Buyers should not have the option to complete a sale.

5. While as Bob, open the Buying tab and find the reserved **Stevens Hoodie (Size M)** transaction  created in step 3.
   - Click **Cancel Reservation** and confirm the transaction becomes Canceled.
   - Return to the listing and confirm it becomes Available again.
   - Both buyers and sellers can cancel a reserved transaction, but completed transactions cannot be canceled.

6. Log in as `evan@stevens.edu` and open **My Requests** to view the seeded Withdrawn request. Then log in as `fiona@stevens.edu` to view the seeded Rejected request and its rejection reason.
   - To test rejection, submit a new request on another user's Available listing, log in as the seller, open **Manage Requests**, and click **Reject Request**.
   - Enter a rejection reason and confirm the request status updates without a page reload.

7. Lastly, log in as `unverified@stevens.edu` and confirm that purchase request and transaction actions are restricted. Verified users must also be prevented from submitting purchase requests on their own listings or managing another user's requests.


### Part D: Browsing & Interaction (Ayush Kakkar)

1. Use an explicitly disposable local database for any seed run: the master seed drops its configured database. Follow [Part D disposable setup](fixtures/part-d/README.md#disposable-local-demo), then open http://localhost:3000. Existing/team data must never be reseeded for this walkthrough.

2. On **Home**, search for `textbook`, choose **Textbooks**, set minimum price **40** and maximum **65**, and select **price-asc**. With the current seed, expect **Calculus Textbook — $45.00 (Available)** followed by **Algorithms Textbook — $60.00 (Reserved)**. Check that the filters stay selected after submission and refresh. Reset, try an unmatched keyword for the empty state, and try minimum 65 / maximum 40 for the validation error. Search for `hoodie`: **Stevens Hoodie (Size M)** should appear with its **Pending** badge. Sold and Canceled listings should stay hidden.

3. Log in as **diana@stevens.edu** (`Password1!`). Open **Favorites**, remove **Calculus Textbook**, and refresh to confirm it stays removed. Find the textbook on Home, open its detail page, click **Save favorite**, and refresh: the button should read **Remove favorite** and the item should be back in Favorites. Diana's seeded favorites also demonstrate Reserved Algorithms and Sold Physics showing their current status.

4. Still as Diana, open **Messages** and the existing **Calculus Textbook** conversation with Alice. Send a message and confirm it appears without a reload. In a separate browser profile, log in as **alice@stevens.edu**, open the same conversation, and reply; refresh Diana's thread to see the reply. Whitespace-only and over-1,000-character messages must be rejected, with errors beside the form. Text resembling HTML must display as text.

5. As Diana, open **Stevens Hoodie (Size M)** from Home and click **Message seller / open conversation**. This is a fresh conversation on the seeded Pending listing: Alice is the seller and Bob owns its pending purchase request, so Diana is an eligible different buyer. Send a message, return to the listing, and click again: it should reopen the same thread. Alice must not be able to message herself. New conversations on Reserved/Sold/Canceled listings remain blocked; existing threads still reopen. As Evan in another profile, try Diana's private thread URL and confirm access is denied. Guests and the unverified seed account must not gain access to protected Favorites/Messages actions.

6. In the same browser/profile, visit **Calculus Textbook → Algorithms Textbook → Calculus Textbook**. On the detail page or Home, **Recently viewed** should put Calculus first, Algorithms second, with neither duplicated and with current Available/Reserved badges. This history is stored per browser, independently of account. Click **Clear History** on Home and refresh Home: it should remain empty. Opening a listing detail page afterward correctly adds that listing back.
