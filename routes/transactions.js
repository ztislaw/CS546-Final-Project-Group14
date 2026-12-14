import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import { getTransactionsByUser, completeTransaction, cancelTransaction } from '../data/transactions.js';

const router = Router();

// Determines the correct HTTP status code for an error
const getErrorStatus = (e) => {
  const message = (e.message || String(e)).toLowerCase();
  
  if (e.status === 400) {
    return 400;
  }

  if (message.includes('not found')) {
    return 404;
  }

  if (message.includes('only the seller') || message.includes('only the buyer') ||
    message.includes('not part of') || message.includes('not a participant') ||
    message.includes('your own') || message.includes('not authorized')) {
    return 403;
  }

  if (message.includes('has changed') || message.includes('already') ||
    message.includes('only reserved') || message.includes('not reserved')) {
    return 409;
  }

  if (message.includes('must be') || message.includes('cannot be empty')) {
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

router.route('/').get(requireLogin, requireVerified, async (req, res) => {
  // render transaction history page (Buying / Selling tabs and status filter)
  try {
    const userId = req.session.user._id.toString();
    const transactions = await getTransactionsByUser(userId);
    const buying = [];
    const selling = [];
    
    // Prepares and separates transactions into buying and selling
    for (const transaction of transactions) {
      transaction._id = transaction._id.toString();
      transaction.listingId = transaction.listingId.toString();
      transaction.buyerId = transaction.buyerId.toString();
      transaction.sellerId = transaction.sellerId.toString();
      transaction.canCancel = transaction.status === 'Reserved';
      transaction.canComplete = transaction.status === 'Reserved' && transaction.sellerId === userId;
      transaction.createdAt = transaction.createdAt.toLocaleDateString();

      if (transaction.completedAt) {
        transaction.completedAt = transaction.completedAt.toLocaleDateString();
      }

      if (transaction.canceledAt) {
        transaction.canceledAt = transaction.canceledAt.toLocaleDateString();
      }

      if (transaction.buyerId === userId) {
        buying.push(transaction);
      }

      if (transaction.sellerId === userId) {
        selling.push(transaction);
      }
    }

    return res.render('transactions', {
      title: 'Transaction History',
      buying: buying,
      selling: selling,
      pageCss: 'transactions.css',
      pageJs: 'transactions.js'
    });
  } catch (e) {
    return res.status(getErrorStatus(e)).render('error', {
      title: 'Error',
      error: getErrorMessage(e)
    });
  }
});


router.route('/:id/complete').post(requireLogin, requireVerified, async (req, res) => {
  // seller marks Reserved transaction Completed and listing Sold (AJAX)
  try {
    const sellerId = req.session.user._id.toString();
    const transactionId = req.params.id;

    const transaction = await completeTransaction(
      transactionId,
      sellerId
    );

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

router.route('/:id/cancel').post(requireLogin, requireVerified, async (req, res) => {
  // buyer or seller cancels Reserved transaction and returns listing to Available (AJAX)
  try {
    const userId = req.session.user._id.toString();
    const transactionId = req.params.id;

    const transaction = await cancelTransaction(
      transactionId,
      userId
    );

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