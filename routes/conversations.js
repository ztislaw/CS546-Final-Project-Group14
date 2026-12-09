import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import { getInbox, getConversation, createConversation, sendMessage } from '../data/conversations.js';
const router = Router();
router.use(requireLogin, requireVerified);
const error = (res, e) => res.status(e.status || 500).json({ error: e.status ? e.message : 'Unable to load conversation. Please try again.' });
router.get('/', async (req, res) => {
  try { return res.render('inbox', { title: 'Messages', threads: (await getInbox(req.session.user._id)).map(t => ({ ...t, _id: t._id.toString() })) }); }
  catch (e) { return error(res, e); }
});
router.post('/', async (req, res) => {
  try { const thread = await createConversation(req.body?.listingId, req.session.user._id); return res.json({ id: thread._id.toString() }); }
  catch (e) { return error(res, e); }
});
router.get('/:id', async (req, res) => {
  try {
    const thread = await getConversation(req.params.id, req.session.user._id);
    return res.render('conversation', { title: 'Conversation', thread: { ...thread, _id: thread._id.toString(), listingId: thread.listingId.toString(), messages: thread.messages.map(m => ({ text: m.text, senderId: m.senderId.toString(), date: m.createdAt.toISOString() })) } });
  } catch (e) { return error(res, e); }
});
router.post('/:id/messages', async (req, res) => {
  try { return res.json({ message: await sendMessage(req.params.id, req.session.user._id, req.body?.text) }); }
  catch (e) { return error(res, e); }
});
export default router;
