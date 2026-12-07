import vals from '../reviewHelpers.js';
import helpers from '../helpers.js';
import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import { getReviewsBySellerId, getEligibleTransactionForReview, createReview, updateReview, deleteReview } from '../data/reviews.js';


const router = Router();

router.route('/sellers/:id').get(async (req, res) => {
  // validate seller ObjectId, load seller profile, average rating, reviews, and review eligibility
  try {
    let sellerId = req.params.id
    sellerId = helpers.checkId(sellerId)
    const results = await getReviewsBySellerId(sellerId)
    const reviews = results.reviews.map((rev => ({
      ...rev,
      _id:rev._id.toString(),
      createdAt: rev.createdAt.toISOString(),
      isAuthor: Boolean(req.session?.user && rev.buyerId.toString() === req.session.user._id)
    })))
    let eligibleTransactionId = null
    if (req.session?.user?.verified && req.session.user._id !== results.seller._id) {
      eligibleTransactionId = await getEligibleTransactionForReview(req.session.user._id, sellerId)
    }
    return res.render('sellerProfile', { title: results.seller.email, pageJs: 'reviews.js', seller: results.seller, averageRating: results.averageRating, reviewCount: results.reviewCount, reviews: reviews, canReview: Boolean(eligibleTransactionId), eligibleTransactionId: eligibleTransactionId });
  }
  catch (e) {
    console.error(e);
    if ([400, 403, 404].includes(e.status)) return res.status(e.status).render('error', { title: 'Error', error: e.message })
    return res.status(500).render('error', { title: 'Error', error: 'Internal Server Error' })
  }

});

router.route('/reviews').post(requireLogin, requireVerified, async (req, res) => {
  // validate inputs, verify completed transaction via C's getTransactionById, create review (AJAX)
  try {
    let { sellerId, transactionId, rating, text } = req.body || {}
    let buyerId = req.session.user._id

    buyerId = helpers.checkId(buyerId)
    sellerId = helpers.checkId(sellerId)
    transactionId = helpers.checkId(transactionId)
    rating = vals.reviewScoreVal(rating)
    text = vals.reviewTextVal(text)

    const result = await createReview(buyerId, sellerId, transactionId, rating, text)

    let review = result.review

    review._id = review._id.toString()
    review.createdAt = review.createdAt.toISOString()

    return res.status(201).json({ review, averageRating: result.averageRating, reviewCount: result.reviewCount })

  }
  catch (e) {
    console.error(e);
    if ([400, 403, 404].includes(e.status)) return res.status(e.status).json({ error: e.message })
    return res.status(500).json({ error: 'Internal Server Error' })
  }

});

router
  .route('/reviews/:id')
  .patch(requireLogin, requireVerified, async (req, res) => {
    // validate review ObjectId & author ownership, update review
    try {
      let reviewId = req.params.id
      reviewId = helpers.checkId(reviewId)
      let { rating, text } = req.body || {}
      const result = await updateReview(reviewId, req.session.user._id, rating, text)
      let review = result.review

      review._id = review._id.toString()
      review.createdAt = review.createdAt.toISOString()
      return res.status(200).json({ review, averageRating: result.averageRating, reviewCount: result.reviewCount })
    }
    catch (e) {
      console.error(e)
      if ([400, 403, 404].includes(e.status)) return res.status(e.status).json({ error: e.message })
      return res.status(500).json({ error: 'Internal Server Error' })
    }
  })
  .delete(requireLogin, requireVerified, async (req, res) => {
    // validate review ObjectId & author ownership, delete review
    try {
      let reviewId = req.params.id
      reviewId = helpers.checkId(reviewId)
      const result = await deleteReview(reviewId, req.session.user._id)
      res.status(200).json({ deleted: true, reviewId, averageRating: result.averageRating, reviewCount: result.reviewCount })
    }
    catch (e) {
      console.error(e)
      if ([400, 403, 404].includes(e.status)) return res.status(e.status).json({ error: e.message })
      return res.status(500).json({ error: 'Internal Server Error' })
    }

  });

export default router;