import { Router } from 'express';
import { browseListings, validateFilters, recentlyViewed } from '../data/browse.js';
import { CATEGORIES } from '../data/listings.js';

const router = Router();
const browseContext = (filters, listings = [], error = '') => ({
  title: 'Browse listings', listings, filters, error,
  categories: CATEGORIES.map(value => ({ value, selected: value === filters.category })),
  sorts: ['newest', 'oldest', 'price-asc', 'price-desc'].map(value => ({ value, selected: value === (filters.sort || 'newest') }))
});

router.get('/', async (req, res) => {
  let filters;
  try {
    filters = validateFilters(req.query);
  } catch (e) {
    // Keep safe scalar inputs in the form so the user can correct a bad range.
    filters = Object.fromEntries(['q', 'category', 'min', 'max', 'sort'].map(key => [key, typeof req.query[key] === 'string' ? req.query[key].slice(0, 100) : '']));
    return res.status(e.status || 400).render('browse', browseContext(filters, [], e.message));
  }
  try {
    return res.render('browse', browseContext(filters, await browseListings(filters)));
  } catch {
    return res.status(500).render('browse', browseContext(filters, [], 'Unable to load listings. Please try again.'));
  }
});

router.post('/recently-viewed', async (req, res) => {
  try {
    return res.json({ listings: await recentlyViewed(req.body?.ids) });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.status ? e.message : 'Unable to load history.' });
  }
});
export default router;
