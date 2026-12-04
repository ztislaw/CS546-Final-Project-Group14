import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';

const router = Router();

router.route('/').get(requireLogin, requireVerified, async (req, res) => {
  // render transaction history page (Buying / Selling tabs and status filter)
  return res.status(501).send('GET /transactions not implemented yet');
});

router.route('/:id/complete').post(requireLogin, requireVerified, async (req, res) => {
  // seller marks Reserved transaction Completed and listing Sold (AJAX)
  return res.status(501).json({ error: 'POST /transactions/:id/complete not implemented yet' });
});

router.route('/:id/cancel').post(requireLogin, requireVerified, async (req, res) => {
  // buyer or seller cancels Reserved transaction and returns listing to Available (AJAX)
  return res.status(501).json({ error: 'POST /transactions/:id/cancel not implemented yet' });
});

export default router;