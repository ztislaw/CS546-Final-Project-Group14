import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';

const router = Router();

router.route('/my').get(requireLogin, requireVerified, async (req, res) => {
  // render buyer's "My Requests" page
  return res.status(501).send('GET /requests/my not implemented yet');
});

router.route('/listing/:listingId').get(requireLogin, requireVerified, async (req, res) => {
  // render seller's request management panel for a listing
  return res.status(501).send('GET /requests/listing/:listingId not implemented yet');
});

router.route('/').post(requireLogin, requireVerified, async (req, res) => {
  // submit new purchase request (AJAX)
  return res.status(501).json({ error: 'POST /requests not implemented yet' });
});

router.route('/:id/withdraw').post(requireLogin, requireVerified, async (req, res) => {
  // buyer withdraws pending request (AJAX)
  return res.status(501).json({ error: 'POST /requests/:id/withdraw not implemented yet' });
});

router.route('/:id/reject').post(requireLogin, requireVerified, async (req, res) => {
  // seller rejects pending request (AJAX)
  return res.status(501).json({ error: 'POST /requests/:id/reject not implemented yet' });
});

router.route('/:id/accept').post(requireLogin, requireVerified, async (req, res) => {
  // atomic accept request, auto-reject others, reserve listing, create transaction (AJAX)
  return res.status(501).json({ error: 'POST /requests/:id/accept not implemented yet' });
});

export default router;