import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';

const router = Router();

router.route('/sellers/:id').get(async (req, res) => {
  // validate seller ObjectId, load seller profile, average rating, reviews, and review eligibility
  return res.status(501).send('GET /sellers/:id not implemented yet');
});

router.route('/reviews').post(requireLogin, requireVerified, async (req, res) => {
  // validate inputs, verify completed transaction via C's getTransactionById, create review (AJAX)
  return res.status(501).json({ error: 'POST /reviews not implemented yet' });
});

router
  .route('/reviews/:id')
  .patch(requireLogin, requireVerified, async (req, res) => {
    // validate review ObjectId & author ownership, update review
    return res.status(501).json({ error: 'PATCH /reviews/:id not implemented yet' });
  })
  .delete(requireLogin, requireVerified, async (req, res) => {
    // validate review ObjectId & author ownership, delete review
    return res.status(501).json({ error: 'DELETE /reviews/:id not implemented yet' });
  });

export default router;