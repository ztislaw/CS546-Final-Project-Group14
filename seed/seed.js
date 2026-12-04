import { dbConnection, closeConnection } from '../config/mongoConnection.js';

// Uncomment each module's seed function as teammates merge their seed files:
// import { seedUsers } from './users.seed.js';
// import { seedListings } from './listings.seed.js';
// import { seedTransactions } from './transactions.seed.js';
// import { seedInteractions } from './interactions.seed.js';
// import { seedReviews } from './reviews.seed.js';

const main = async () => {
  const db = await dbConnection();

  try {
    await db.dropDatabase();
    console.log('Cleared existing database.');

    // 1. A — Users 
    // const seededUsers = await seedUsers();

    // 2. B — Listings
    // const seededListings = await seedListings(seededUsers);

    // 3. C — 
    // const seededTransactions = await seedTransactions(seededUsers, seededListings);

    // 4. D — Favorites & Conversations (needs user IDs and listing IDs)
    // await seedInteractions(seededUsers, seededListings);

    // 5. A — Reviews (needs buyer/seller IDs and Completed transaction IDs)
    // await seedReviews(seededUsers, seededTransactions);

    console.log('Done seeding database.');
  } catch (e) {
    console.error('Error seeding database:', e);
    process.exitCode = 1;
  } finally {
    await closeConnection();
  }
};

main();