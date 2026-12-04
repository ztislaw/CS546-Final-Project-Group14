import { Router } from 'express';

const router = Router();

router.route('/').get(async (req, res) => {
  // search, filter, sort active listings (hide Sold & Canceled) and render home page
  return res.render('error', {
    title: 'Stevens Campus Marketplace',
    error: 'Home browse page placeholder (Owner: D)'
  });
});

router.route('/recently-viewed').post(async (req, res) => {
  // return current status for localStorage listing IDs, excluding delisted items (AJAX)
  return res.status(501).json({ error: 'POST /recently-viewed not implemented yet' });
});

export default router;