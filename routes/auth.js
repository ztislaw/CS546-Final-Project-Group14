import { Router } from 'express';
import { redirectIfAuthenticated, requireLogin } from '../middleware.js';

const router = Router();

router
  .route('/register')
  .get(redirectIfAuthenticated, async (req, res) => {
    return res.render('register', { title: 'Register' });
  })
  .post(redirectIfAuthenticated, async (req, res) => {
    // validate @stevens.edu email & password, create user, send verification email
    return res.status(501).send('POST /register not implemented yet');
  });

router
  .route('/login')
  .get(redirectIfAuthenticated, async (req, res) => {
    return res.render('login', { title: 'Log In' });
  })
  .post(redirectIfAuthenticated, async (req, res) => {
    // validate credentials (case-insensitive email), set req.session.user
    return res.status(501).send('POST /login not implemented yet');
  });

router.route('/logout').get(requireLogin, async (req, res) => {
  // destroy session and clear MarketAuthState cookie
  return res.status(501).send('GET /logout not implemented yet');
});

router.route('/verify').get(async (req, res) => {
  // validate token query param, verify account, render verify view
  return res.status(501).send('GET /verify not implemented yet');
});

router
  .route('/resend-verification')
  .get(async (req, res) => {
    return res.render('resend', { title: 'Resend Verification Email' });
  })
  .post(async (req, res) => {
    // check rate limit, issue new token, invalidate old token, send email
    return res.status(501).send('POST /resend-verification not implemented yet');
  });

export default router;