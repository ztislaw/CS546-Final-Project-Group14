const isAjaxRequest = (req) => {
  return Boolean(
    req.xhr ||
      req.is('application/json') ||
      req.headers.accept?.includes('application/json')
  );
};

// Logs every incoming request with timestamp, HTTP method, path, and auth/verification state
export const requestLogger = (req, res, next) => {
  const now = new Date().toUTCString();
  const method = req.method;
  const path = req.path;

  let authStatus = 'Non-Authenticated';
  if (req.session?.user) {
    authStatus = req.session.user.verified
      ? `Authenticated & Verified (${req.session.user.email})`
      : `Authenticated & Unverified (${req.session.user.email})`;
  }

  console.log(`[${now}]: ${method} ${path} (${authStatus})`);
  return next();
};

// Redirects already logged-in users away from guest-only auth pages (/login, /register)
export const redirectIfAuthenticated = (req, res, next) => {
  if (!req.session?.user) return next();
  return res.redirect('/');
};

// Protects routes that require an authenticated user
export const requireLogin = (req, res, next) => {
  if (!req.session?.user) {
    if (isAjaxRequest(req)) {
      return res
        .status(401)
        .json({ error: 'You must be logged in to perform this action.' });
    }
    return res.redirect('/login');
  }
  return next();
};

// Protects marketplace routes that require both login and a verified @stevens.edu account
export const requireVerified = (req, res, next) => {
  if (!req.session?.user) {
    if (isAjaxRequest(req)) {
      return res
        .status(401)
        .json({ error: 'You must be logged in to perform this action.' });
    }
    return res.redirect('/login');
  }

  if (!req.session.user.verified) {
    if (isAjaxRequest(req)) {
      return res.status(403).json({
        error: 'You must verify your Stevens email before performing this action.'
      });
    }
    return res.redirect('/resend-verification');
  }

  return next();
};