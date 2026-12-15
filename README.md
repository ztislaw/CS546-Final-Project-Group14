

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



### Part D: Browsing & Interaction (Ayush Kakkar)
