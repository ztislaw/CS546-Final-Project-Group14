import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import { submitRequest, withdrawRequest, rejectRequest, acceptRequest, getRequestsByBuyer, getRequestsByListing } from '../data/requests.js';

const router = Router();

// Determines the correct HTTP status code for an error
const getErrorStatus = (e) => {
  const message = e.message || String(e);

  if (e.status === 400) {
    return 400;
  }

  if (message.includes('not found')) {
    return 404;
  }

  if (message.includes('your own')) {
    return 403;
  }

  if (message.includes('has changed') || message.includes('already') ||
    message.includes('Only pending') || message.includes('not accepting') ||
    message.includes('cannot accept')){
    return 409;
  }

  if (message.includes('must be') || message.includes('cannot be empty') ||
    message.includes('cannot exceed')) {
    return 400;
  }
  return 500;
};

// Returns the correct error message
const getErrorMessage = (e) => {
  if (getErrorStatus(e) === 500) {
    console.error(e);
    return 'Internal Server Error';
  }
  return e.message || String(e);
};

router.route('/my').get(requireLogin, requireVerified, async (req, res) => {
  // render buyer's "My Requests" page
  try {
    const buyerId = req.session.user._id.toString();
    const requests = await getRequestsByBuyer(buyerId);
    
    // Gets ready each request for display
    for (const request of requests) {
      request._id = request._id.toString();
      request.listingId = request.listingId.toString();
      request.canWithdraw = request.status === 'Pending';
      request.createdAt = request.createdAt.toLocaleDateString();
    }
    return res.render('myRequests', {
      title: 'My Requests',
      requests: requests,
      pageCss: 'transactions.css',
      pageJs: 'requests.js'
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).render('error', {
      title: 'Error',
      error: getErrorMessage(e)
    });
  }
});

router.route('/listing/:listingId').get(requireLogin, requireVerified, async (req, res) => {
  // render seller's request management panel for a listing
  try {
    const sellerId = req.session.user._id.toString();
    const listingId = req.params.listingId;

    const listing = await getRequestsByListing(
      listingId,
      sellerId
    );
    
    // Gets each request ready for display
    listing._id = listing._id.toString();

    for (const request of listing.requests) {
      request._id = request._id.toString();
      request.listingId = request.listingId.toString();
      request.canAccept = request.status === 'Pending' && listing.status === 'Pending';
      request.canReject = request.status === 'Pending';
      request.createdAt = request.createdAt.toLocaleDateString();
    }

    return res.render('sellerRequests', {
      title: 'Manage Purchase Requests',
      listing: listing,
      requests: listing.requests,
      pageCss: '/public/css/transactions.css',
      pageJs: '/public/js/requests.js'
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).render('error', {
      title: 'Error',
      error: getErrorMessage(e)
    });
  }
});

router.route('/').post(requireLogin, requireVerified, async (req, res) => {
  // submit new purchase request (AJAX)
  try {
    const buyerId = req.session.user._id.toString();

    const {
      listingId,
      message,
      pickupAvailability
    } = req.body || {};

    const request = await submitRequest(
      listingId,
      buyerId,
      message,
      pickupAvailability
    );

    return res.status(201).json({
      success: true,
      request: request
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).json({
      error: getErrorMessage(e)
    });
  }
});

router.route('/:id/withdraw').post(requireLogin, requireVerified, async (req, res) => {
  // buyer withdraws pending request (AJAX)
  try {
    const buyerId = req.session.user._id.toString();
    const requestId = req.params.id;
    const request = await withdrawRequest(requestId, buyerId);

    return res.status(200).json({
      success: true,
      request: request
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).json({ 
      error: getErrorMessage(e)
    });
  }
});

router.route('/:id/reject').post(requireLogin, requireVerified, async (req, res) => {
  // seller rejects pending request (AJAX)
  try {
    const sellerId = req.session.user._id.toString();
    const requestId = req.params.id;
    const { rejectReason } = req.body || {};

    const request = await rejectRequest(
      requestId,
      sellerId,
      rejectReason
    );

    return res.status(200).json({
      success: true,
      request: request
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).json({
      error: getErrorMessage(e)
    });
  }
});

router.route('/:id/accept').post(requireLogin, requireVerified, async (req, res) => {
  // atomic accept request, auto-reject others, reserve listing, create transaction (AJAX)
  try {
    const sellerId = req.session.user._id.toString();
    const requestId = req.params.id;
    const transaction = await acceptRequest(requestId, sellerId);

    return res.status(200).json({
      success: true,
      transaction: transaction
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).json({
      error: getErrorMessage(e)
    });
  }
});

export default router;