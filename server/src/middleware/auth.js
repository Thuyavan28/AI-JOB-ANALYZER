const { supabaseAdmin } = require('../config/supabase');

/**
 * Authentication middleware.
 * Verifies the Bearer JWT from Supabase Auth.
 * Attaches req.user = { id, email } from the verified token.
 * Never trusts a user ID sent in request body or params.
 */
async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    // Attach verified user to request — this is the ONLY source of truth for user ID
    req.user = {
      id: user.id,
      email: user.email,
    };

    next();
  } catch (err) {
    console.error('[Auth Middleware] Token verification failed:', err.message);
    return res.status(401).json({ error: 'Token verification failed.' });
  }
}

module.exports = { authenticate };
