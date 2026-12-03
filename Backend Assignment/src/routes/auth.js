const crypto = require('node:crypto');
const express = require('express');
const { AppError } = require('../middleware/errorHandler');
const { issueToken } = require('../middleware/auth');

const USERS = {
  admin: { password: process.env.ADMIN_PASSWORD || 'admin123', role: 'admin' },
  user: { password: process.env.USER_PASSWORD || 'user123', role: 'user' }
};

function safeCompare(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function createAuthRouter() {
  const router = express.Router();

  router.post('/login', (req, res, next) => {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || typeof password !== 'string') {
      return next(new AppError(400, 'username and password are required'));
    }

    const record = USERS[username];
    if (!record || !safeCompare(password, record.password)) {
      return next(new AppError(401, 'Invalid username or password'));
    }

    const expiresIn = 3600;
    const token = issueToken({ sub: username, role: record.role }, expiresIn);

    return res.status(200).json({
      token,
      tokenType: 'Bearer',
      expiresIn,
      user: {
        username,
        role: record.role
      }
    });
  });

  return router;
}

module.exports = {
  createAuthRouter
};
