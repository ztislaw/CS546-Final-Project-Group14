import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';

const router = Router();

router
  .route('/')
  .get(requireLogin, requireVerified, async (req, res) => {
    // render user's inbox
    return res.status(501).send('GET /conversations not implemented yet');
  })
  .post(requireLogin, requireVerified, async (req, res) => {
    // start conversation on an Available or Pending listing
    return res.status(501).json({ error: 'POST /conversations not implemented yet' });
  });

router.route('/:id').get(requireLogin, requireVerified, async (req, res) => {
  // verify participant ownership and render conversation thread
  return res.status(501).send('GET /conversations/:id not implemented yet');
});

router.route('/:id/messages').post(requireLogin, requireVerified, async (req, res) => {
  // verify participant ownership & 1,000-char limit, append message (AJAX)
  return res.status(501).json({ error: 'POST /conversations/:id/messages not implemented yet' });
});

export default router;