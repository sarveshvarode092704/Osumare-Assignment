const crypto = require('node:crypto');
const { AppError } = require('./errorHandler');

const DEFAULT_SECRET = 'dev-task-api-secret-change-in-production';

function getSecret() {
  return process.env.JWT_SECRET || DEFAULT_SECRET;
}

function isAuthEnabled() {
  return process.env.ENABLE_AUTH === 'true';
}

function encodeBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function decodeBase64Url(input) {
  const normalized = input.replaceAll('-', '+').replaceAll('_', '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, 'base64').toString('utf8');
}

function signSegment(data) {
  return crypto
    .createHmac('sha256', getSecret())
    .update(data)
    .digest('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function issueToken(payload, ttlSeconds = 3600) {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowSeconds = Math.floor(Date.now() / 1000);
  const body = encodeBase64Url(
    JSON.stringify({
      ...payload,
      iat: nowSeconds,
      exp: nowSeconds + ttlSeconds
    })
  );
  const signature = signSegment(`${header}.${body}`);
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new AppError(401, 'Malformed authorization token');
  }

  const [header, body, signature] = parts;
  const expectedSignature = signSegment(`${header}.${body}`);

  const providedBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError(401, 'Invalid authorization token');
  }

  let claims;
  try {
    claims = JSON.parse(decodeBase64Url(body));
  } catch {
    throw new AppError(401, 'Invalid token payload');
  }

  if (typeof claims.exp !== 'number' || claims.exp < Math.floor(Date.now() / 1000)) {
    throw new AppError(401, 'Authorization token has expired');
  }

  return claims;
}

function authenticate(req, res, next) {
  if (!isAuthEnabled()) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required. Provide a Bearer token.'));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(new AppError(401, 'Authentication token cannot be empty'));
  }

  try {
    req.user = verifyToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!isAuthEnabled()) {
      return next();
    }

    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}`)
      );
    }

    return next();
  };
}

module.exports = {
  isAuthEnabled,
  issueToken,
  verifyToken,
  authenticate,
  authorize
};
