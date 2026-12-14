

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
