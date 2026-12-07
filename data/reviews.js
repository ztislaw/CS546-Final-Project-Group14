import vals from '../reviewHelpers.js';
import helpers from '../helpers.js';
import { users, transactions, listings } from "../config/mongoCollections.js"
import { ObjectId } from 'mongodb';
import { getTransactionById } from "../data/transactions.js"


export async function getReviewsBySellerId(sellerId) {
    sellerId = helpers.checkId(sellerId)

    const usersCollection = await users();
    const seller = await usersCollection.findOne({ _id: new ObjectId(sellerId) })

    if (!seller) throw Object.assign(new Error('Seller not found'), { status: 404 });

    const reviews = seller.reviews.toSorted((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const reviewCount = reviews.length
    const averageRating = reviews.length === 0 ? 0 : Math.round(((reviews.reduce((x, y) => x + y.rating, 0)) / reviewCount) * 10) / 10

    return {
        seller: {
            _id: seller._id.toString(),
            email: seller.email
        },
        reviews: reviews, reviewCount: reviewCount, averageRating: averageRating
    }

}

export async function getEligibleTransactionForReview(buyerId, sellerId) {
    buyerId = helpers.checkId(buyerId)
    sellerId = helpers.checkId(sellerId)

    if (buyerId === sellerId) throw vals.ReviewErr("buyer cannot review themselves")

    const transactionsCollection = await transactions();
    const transaction = await transactionsCollection.find({ status: "Completed", buyerId: new ObjectId(buyerId), sellerId: new ObjectId(sellerId) }).toArray();
    let transactionIds = transaction.map(x => x._id.toString())

    const usersCollection = await users();
    const seller = await usersCollection.findOne({ _id: new ObjectId(sellerId) })

    if (!seller) throw Object.assign(new Error('Seller not found'), { status: 404 });

    let reviews = seller.reviews.map(x => x.transactionId.toString())

    transactionIds = transactionIds.filter(x => !reviews.includes(x))

    return transactionIds.length === 0 ? null : transactionIds[0]

}

export async function createReview(buyerId, sellerId, transactionId, rating, text) {
    buyerId = helpers.checkId(buyerId)
    sellerId = helpers.checkId(sellerId)
    transactionId = helpers.checkId(transactionId)
    rating = vals.reviewScoreVal(rating)
    text = vals.reviewTextVal(text)

    if (buyerId === sellerId) throw vals.ReviewErr("Buyer cannot review seller")

    const transaction = await getTransactionById(transactionId)

    if (!transaction) throw vals.ReviewErr("Transaction does not exist")

    if (transaction.status !== "Completed") throw vals.ReviewErr("Transaction is not completed")
    if (transaction.buyerId.toString() !== buyerId) throw vals.ReviewErr("Transaction not done by current buyer")
    if (transaction.sellerId.toString() !== sellerId) throw vals.ReviewErr("Transaction not done by current seller")

    const usersCollection = await users();
    const seller = await usersCollection.findOne({ _id: new ObjectId(sellerId) })

    if (!seller) throw Object.assign(new Error('Seller not found'), { status: 404 });

    const listingId = helpers.checkId(transaction.listingId?.toString())

    const listingsCollection = await listings()
    const listing = await listingsCollection.findOne({ _id: new ObjectId(listingId) })

    if (!listing) throw Object.assign(new Error('Listing not found'), { status: 404 });

    if (listing.status !== "Sold") throw vals.ReviewErr("Listing not sold")

    let reviews = seller.reviews.toSorted((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    let reviewsIds = reviews.map(x => x.transactionId.toString())

    if (reviewsIds.includes(transactionId.toString())) throw vals.ReviewErr("Review already created for that transaction")

    const today = new Date()

    const newReview = {
        _id: new ObjectId(),
        transactionId: new ObjectId(transactionId),
        buyerId: new ObjectId(buyerId),
        sellerId: new ObjectId(sellerId),
        rating: rating,
        text: text,
        createdAt: today,
        updatedAt: today,
    }

    const result = await usersCollection.updateOne(
        { _id: new ObjectId(sellerId), 'reviews.transactionId': { $ne: new ObjectId(transactionId) } },
        { $push: { reviews: newReview } }
    )

    if (result.matchedCount === 0) {
        throw new Error('Update failed: Transaction not found.');
    }

    if (result.modifiedCount === 0) {
        throw new Error('Update failed: Document matched, but no changes were made.');
    }

    const reviewCount = reviews.length + 1
    const averageRating = reviews.length === 0 ? rating : Math.round(((reviews.reduce((x, y) => x + y.rating, 0) + rating) / reviewCount) * 10) / 10

    return { review: newReview, reviewCount: reviewCount, averageRating: averageRating }

}

export async function updateReview(reviewId, buyerId, rating, text) {
    reviewId = helpers.checkId(reviewId)
    buyerId = helpers.checkId(buyerId)
    rating = vals.reviewScoreVal(rating)
    text = vals.reviewTextVal(text)

    const usersCollection = await users()
    const seller = await usersCollection.findOne({ "reviews._id": new ObjectId(reviewId) })

    if (!seller) throw Object.assign(new Error('Seller not found'), { status: 404 });

    const targetReview = seller.reviews.find((r) => r._id.toString() === reviewId)

    if (helpers.checkId(targetReview.buyerId.toString()) !== buyerId) throw Object.assign(new Error("Incorrect buyer info in original review"), { status: 403 });

    const result = await usersCollection.updateOne(
        { _id: seller._id, 'reviews._id': new ObjectId(reviewId) },
        {
            $set: {
                "reviews.$.rating": rating,
                "reviews.$.text": text,
                "reviews.$.updatedAt": new Date()
            }
        }
    )

    if (result.matchedCount === 0) {
        throw new Error('Update failed: Transaction not found.');
    }

    if (result.modifiedCount === 0) {
        throw new Error('Update failed: Document matched, but no changes were made.');
    }

    const reviews = seller.reviews
    const updateInd = reviews.findIndex(item => item._id.toString() === reviewId);

    reviews[updateInd].rating = rating
    reviews[updateInd].text = text
    reviews[updateInd].updatedAt = new Date()

    const reviewCount = reviews.length
    const averageRating = reviews.length === 0 ? rating : Math.round(((reviews.reduce((x, y) => x + y.rating, 0)) / reviewCount) * 10) / 10

    return { review: reviews[updateInd], reviewCount: reviewCount, averageRating: averageRating }
}

export async function deleteReview(reviewId, buyerId) {
    reviewId = helpers.checkId(reviewId)
    buyerId = helpers.checkId(buyerId)

    const usersCollection = await users()
    const seller = await usersCollection.findOne({ "reviews._id": new ObjectId(reviewId) })

    if (!seller) throw Object.assign(new Error('Seller not found'), { status: 404 });

    const targetReview = seller.reviews.find((r) => r._id.toString() === reviewId)

    if (helpers.checkId(targetReview.buyerId.toString()) !== buyerId) throw Object.assign(new Error("Incorrect buyer info in original review"), { status: 403 });

    const result = await usersCollection.updateOne(
        { _id: seller._id, 'reviews._id': new ObjectId(reviewId) },
        {
            $pull: {
                "reviews": { "_id": new ObjectId(reviewId) }
            }
        }
    )

    if (result.matchedCount === 0) {
        throw new Error('Update failed: Transaction not found.');
    }

    if (result.modifiedCount === 0) {
        throw new Error('Update failed: Document matched, but no changes were made.');
    }

    const reviews = seller.reviews.filter(item => item._id.toString() !== reviewId);

    const reviewCount = reviews.length
    const averageRating = reviews.length === 0 ? 0 : Math.round(((reviews.reduce((x, y) => x + y.rating, 0)) / reviewCount) * 10) / 10

   return { deleted: true, reviewId, reviewCount, averageRating }
}