'use strict';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const COOKIE = 'rp_session';
const SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';
const PROD = process.env.NODE_ENV === 'production';

const hashPassword = (pw) => bcrypt.hash(pw, 12);
const verifyPassword = (pw, hash) => bcrypt.compare(pw, hash);

function issueSession(res, user) {
  const token = jwt.sign({ uid: user.id }, SECRET, { expiresIn: '7d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: PROD,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}
function clearSession(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure: PROD });
}

function currentUser(req) {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return null;
  try {
    const { uid } = jwt.verify(token, SECRET);
    return db.prepare('SELECT id, nome, email, role, created_at FROM users WHERE id = ?').get(uid) || null;
  } catch (e) {
    return null;
  }
}

function requireAuth(req, res, next) {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ error: 'Non autenticato.' });
  req.user = u;
  next();
}
function requireCommander(req, res, next) {
  if (!req.user || req.user.role !== 'comandante')
    return res.status(403).json({ error: 'Riservato al comandante.' });
  next();
}

module.exports = {
  COOKIE, hashPassword, verifyPassword, issueSession, clearSession,
  currentUser, requireAuth, requireCommander,
};
