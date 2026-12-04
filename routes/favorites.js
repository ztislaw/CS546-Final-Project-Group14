import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';

const router = Router();

router.route('/').get(requireLogin, requireVerified, async (req, res) => {
  // render user's favorites page with current listing statuses
  return res.status(501).send('GET /favorites not implemented yet');
});

router
  .route('/:listingId')
  .post(requireLogin, requireVerified, async (req, res) => {
    // add listing to user's favorites
    return res.status(501).json({ error: 'POST /favorites/:listingId not implemented yet' });
  })
  .delete(requireLogin, requireVerified, async (req, res) => {
    // remove listing from user's favorites
    return res.status(501).json({ error: 'DELETE /favorites/:listingId not implemented yet' });
  });

export default router;