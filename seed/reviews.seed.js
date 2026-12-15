import { createReview } from "../data/reviews.js"

export async function seedReviews(seededTransactions){
if (!Array.isArray(seededTransactions)) {
    throw new Error('seedReviews needs an array of seeded transactions');
  }

  const completed = seededTransactions.filter(
    (transaction) => transaction?.status === 'Completed'
  );

  if (completed.length === 0) {
    console.log('Seeded 0 reviews');
    return [];
  }

  const target = completed[1];
  const { review } = await createReview(
    target.buyerId.toString(),
    target.sellerId.toString(),
    target._id.toString(),
    4,
    'Great seller, quick meetup on campus and exactly as described!'
  );

  console.log('Seeded 1 review');
  return [review];
}


