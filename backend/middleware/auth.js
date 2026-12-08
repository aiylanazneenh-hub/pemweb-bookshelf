import jwt from 'jsonwebtoken';

function readToken(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' ? token : null;
}

export function requireLogin(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ message: 'Silakan login terlebih dahulu' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Silakan login terlebih dahulu' });
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Hanya admin yang boleh mengakses' });
  next();
}

export function optionalLogin(req, res, next) {
  const token = readToken(req);
  if (token) {
    try { req.user = jwt.verify(token, process.env.JWT_SECRET); } catch { /* abaikan */ }
  }
  next();
}