import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import { getFavorites, setFavorite } from '../data/favorites.js';
const router = Router();
router.use(requireLogin, requireVerified);
router.get('/', async (req, res) => {
  try {
    const listings = await getFavorites(req.session.user._id);
    if (req.accepts(['html', 'json']) === 'json') return res.json({ listings });
    return res.render('favorites', { title: 'My favorites', listings });
  } catch (e) { return res.status(e.status || 500).json({ error: e.status ? e.message : 'Unable to load favorites.' }); }
});
for (const method of ['post', 'delete']) router[method]('/:listingId', async (req, res) => {
  try { return res.json(await setFavorite(req.session.user._id, req.params.listingId, method === 'post')); }
  catch (e) { return res.status(e.status || 500).json({ error: e.status ? e.message : 'Unable to update favorite.' }); }
});
export default router;
