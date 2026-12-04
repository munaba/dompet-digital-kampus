const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { HttpError } = require('../errors');

// Wajib login. Mengisi req.user = { id, role }
function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Silakan login terlebih dahulu');
  try {
    const payload = jwt.verify(token, jwtSecret);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    throw new HttpError(401, 'Sesi tidak valid atau sudah habis, silakan login ulang');
  }
}

// Wajib role tertentu, mis. requireRole('ADMIN')
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) throw new HttpError(403, 'Kamu tidak punya akses ke fitur ini');
  next();
};

module.exports = { requireAuth, requireRole };
