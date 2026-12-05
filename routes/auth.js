import { Router } from 'express';
import { redirectIfAuthenticated, requireLogin } from '../middleware.js';
import vals from '../authHelpers.js';
import { createUser, authenticateUser } from '../data/users.js';

const router = Router();

router
  .route('/register')
  .get(redirectIfAuthenticated, async (req, res) => {
    return res.render('register', { pageJs: 'form_validate.js', title: 'Register' });
  })
  .post(redirectIfAuthenticated, async (req, res) => {
    // validate @stevens.edu email & password, create user, send verification email
    let {email, password, confirmPassword} = req.body
    try{
      email = vals.authEmailVal(email)
      password = vals.authPasswordVal(password)
      if (password !== confirmPassword) throw vals.AuthErr("Confirm Password must equal Password")
      const newUser = await createUser(email,password)
      if (newUser?.userCreated) return res.redirect("/login")
      throw new Error('Internal Server Error')
    } 
    catch (e) {
      if (e.status === 400) {
        const emailInput = typeof req.body?.email === 'string' ? req.body.email : '';
        return res.status(400).render('register', { pageJs: 'form_validate.js', email: emailInput, title: 'Register', error: e.message });
      }
      console.error(e);
      return res.status(500).render('error', { title: 'Error', error: 'Internal Server Error' });
    }
  });

router
  .route('/login')
  .get(redirectIfAuthenticated, async (req, res) => {
    return res.render('login', { pageJs: 'form_validate.js', title: 'Log In' });
  })
  .post(redirectIfAuthenticated, async (req, res) => {
    // validate credentials (case-insensitive email), set req.session.user
    let {email, password} = req.body
    try{
      email = vals.authEmailVal(email)
      password = vals.authLoginVal(password)
      const user = await authenticateUser(email,password)
      req.session.user = user
      return res.redirect('/')
    } 
    catch(e){
      if (e.status === 400) {
        const emailInput = typeof req.body?.email === 'string' ? req.body.email : '';
        return res.status(400).render('login', { pageJs: 'form_validate.js', email:email, title: 'Log In', error: e.message });
      }
      console.error(e);
      return res.status(500).render('error', { title: 'Error', error: 'Internal Server Error' });
    
    }
  });

router.route('/logout').get(requireLogin, async (req, res) => {
  // destroy session and clear MarketAuthState cookie
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).render('error', {
        title: 'Error',
        error: 'Could not sign out at this time.'
      });
    }
    res.clearCookie('MarketAuthState');
    return res.redirect('/login');
  });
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