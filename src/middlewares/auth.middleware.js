const User = require('../models/User.model');
const AppError = require('../utils/appError');
const { verifyToken } = require('../utils/auth.utils');

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

async function resolveUserFromRequest(req) {
  const token = extractBearerToken(req);
  if (!token) return null;

  const decoded = verifyToken(token);
  if (!decoded?.sub) return null;

  const user = await User.findById(decoded.sub).lean();
  if (!user) return null;

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  };
}

async function requireAuth(req, res, next) {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      throw new AppError('Authentication required. Please log in.', 401);
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

async function optionalAuth(req, res, next) {
  try {
    req.user = await resolveUserFromRequest(req);
    next();
  } catch {
    req.user = null;
    next();
  }
}

module.exports = {
  requireAuth,
  optionalAuth
};

