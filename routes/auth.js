import { Router } from 'express';
import { redirectIfAuthenticated, requireLogin } from '../middleware.js';
import vals from '../authHelpers.js';
import { createUser, authenticateUser, verifyEmailToken, resendVerificationEmail } from '../data/users.js';
import { sendVerificationEmail } from '../mailer.js'

const router = Router();

router
  .route('/register')
  .get(redirectIfAuthenticated, async (req, res) => {
    return res.render('register', { pageJs: 'form_validate.js', title: 'Register' });
  })
  .post(redirectIfAuthenticated, async (req, res) => {
    // validate @stevens.edu email & password, create user, send verification email

    try {
      let { email, password, confirmPassword } = req.body || {}
      email = vals.authEmailVal(email)
      password = vals.authPasswordVal(password)
      if (password !== confirmPassword) throw vals.AuthErr("Confirm Password must equal Password")
      const newUser = await createUser(email, password)
      const confirmation = await sendVerificationEmail(newUser.email, newUser.token)

      if (!confirmation) throw new Error("Failed to sned email")

      if (newUser?.userCreated) return res.redirect("/login")
      throw new Error('Internal Server Error')
    }
    catch (e) {
      console.error(e);
      if (e.status === 400) {
        const emailInput = typeof req.body?.email === 'string' ? req.body.email : '';
        return res.status(400).render('register', { pageJs: 'form_validate.js', email: emailInput, title: 'Register', error: e.message });
      }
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
    try {
      let { email, password } = req.body || {}
      email = vals.authEmailVal(email)
      password = vals.authLoginVal(password)
      const user = await authenticateUser(email, password)
      req.session.user = user
      return res.redirect('/')
    }
    catch (e) {
      console.error(e);
      if (e.status === 400) {
        const emailInput = typeof req.body?.email === 'string' ? req.body.email : '';
        return res.status(400).render('login', { pageJs: 'form_validate.js', email: emailInput, title: 'Log In', error: e.message });
      }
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
  try {
    const token = req.query.token
    const result = await verifyEmailToken(token)

    if (req.session?.user && req.session.user._id === result?._id) {
      req.session.user.verified = true
      res.locals.verified = true
    }

    return res.render('verify', { title: 'Email Verification', success: true, message: "Your account was verified!" });

  }
  catch (e) {
    console.error(e);
    if (e.status === 400) {
      return res.status(400).render('verify', { title: 'Email Verification', success: false, error: e.message });
    }
    return res.status(500).render('error', { title: 'Error', error: 'Internal Server Error' });
  }
});

router
  .route('/resend-verification')
  .get(async (req, res) => {
    return res.render('resend', { pageJs: 'form_validate.js', email: req.session?.user?.email || '', title: 'Resend Verification Email' });
  })
  .post(async (req, res) => {
    try {
      let email = req.body?.email
      email = vals.authEmailVal(email)
      const result = await resendVerificationEmail(email)
      const confirmation = await sendVerificationEmail(email, result.token)

      return res.render('resend', { title: "Resend Verification", pageJs: 'form_validate.js', email: email, message: 'New Verification link was sent' });

    }
    catch (e) {
      console.error(e);
      if (e.status === 400) {
        const emailInput = typeof req.body?.email === 'string' ? req.body.email : '';
        return res.status(400).render('resend', { title: "Resend Verification", pageJs: 'form_validate.js', email: emailInput, error: e.message });
      }
      return res.status(500).render('error', { title: 'Error', error: 'Internal Server Error' });
    }
  });

export default router;