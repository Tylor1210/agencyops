'use strict';
const { createHash, timingSafeEqual } = require('node:crypto');
const digest = input => createHash('sha256').update(input).digest();

// Single-operator deployment. The UI's role selector is never an identity.
module.exports = function access(env) {
  const password = env.AGENCY_ADMIN_PASSWORD;
  const origin = env.AGENCY_ORIGIN;
  let url;
  try { url = new URL(origin); } catch { /* fail closed below */ }
  const local = url && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!url || url.origin !== origin || (url.protocol !== 'https:' &&
      !(local && url.protocol === 'http:' && env.NODE_ENV !== 'production')) ||
      !password || password.length < 24 || password.trim() !== password) {
    throw new Error('Set AGENCY_ORIGIN to the canonical HTTPS origin and AGENCY_ADMIN_PASSWORD to a random secret of at least 24 characters.');
  }
  const expected = digest('admin:' + password);
  return (req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
      'Referrer-Policy': 'no-referrer'
    });
    if (req.get('host') !== url.host ||
        (url.protocol === 'https:' && !req.socket.encrypted && req.get('x-forwarded-proto') !== 'https')) {
      return res.sendStatus(403);
    }
    if (req.get('sec-fetch-site') === 'cross-site' ||
        (req.get('origin') && req.get('origin') !== origin) ||
        (!['GET','HEAD'].includes(req.method) &&
         (req.get('origin') !== origin || req.get('x-agency-request') !== '1'))) {
      return res.sendStatus(403);
    }
    const token = /^Basic ([A-Za-z0-9+/]+=*)$/i.exec(req.get('authorization') || '');
    if (!token || !timingSafeEqual(expected, digest(Buffer.from(token[1], 'base64')))) {
      res.set('WWW-Authenticate', 'Basic realm="Agency Ops", charset="UTF-8"');
      return res.status(401).json({ error: 'Sign in required' });
    }
    next();
  };
};
