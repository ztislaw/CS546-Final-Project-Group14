import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';

const router = Router();

router
  .route('/new')
  .get(requireLogin, requireVerified, async (req, res) => {
    // render create listing page
    return res.status(501).send('GET /listings/new not implemented yet');
  })
  .post(requireLogin, requireVerified, async (req, res) => {
    // handle multer upload / imageUrl, validate fields, create listing
    return res.status(501).send('POST /listings/new not implemented yet');
  });

router.route('/my').get(requireLogin, requireVerified, async (req, res) => {
  // render seller's "My Listings" dashboard grouped by status
  return res.status(501).send('GET /listings/my not implemented yet');
});

router
  .route('/:id')
  .get(async (req, res) => {
    // validate listing ObjectId, render listing detail page with partials for A, C, and D
    return res.status(501).send('GET /listings/:id not implemented yet');
  })
  .delete(requireLogin, requireVerified, async (req, res) => {
    // soft-delete listing, call C's delistListing() and D's removeListingFromAllFavorites()
    return res.status(501).json({ error: 'DELETE /listings/:id not implemented yet' });
  });

router
  .route('/:id/edit')
  .get(requireLogin, requireVerified, async (req, res) => {
    // check seller ownership & status, render edit listing page
    return res.status(501).send('GET /listings/:id/edit not implemented yet');
  })
  .post(requireLogin, requireVerified, async (req, res) => {
    // block edits if Reserved/Sold, validate fields, update listing
    return res.status(501).send('POST /listings/:id/edit not implemented yet');
  });

export default router;