const Joi = require('joi');
const mongoose = require('mongoose');
const User = require('../models/User.model');
const ScanLog = require('../models/ScanLog.model');
const AppError = require('../utils/appError');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth.utils');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().messages({
    'string.min': 'Name must be at least 2 characters',
    'any.required': 'Name is required'
  }),
  email: Joi.string().trim().email().required().messages({
    'string.email': 'Please enter a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().min(6).max(128).required().messages({
    'string.min': 'Password must be at least 6 characters',
    'any.required': 'Password is required'
  })
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(1).required()
});

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).optional(),
  currentPassword: Joi.string().min(1).optional(),
  newPassword: Joi.string().min(6).max(128).optional()
});

function ensureDbReady() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError('Database is not connected. Authentication requires MongoDB.', 503);
  }
}

function sanitizeUser(user) {
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    role: user.role || 'analyst',
    avatarColor: user.avatarColor || 'from-cyan-400 to-blue-500',
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  };
}

function issueAuthResponse(user) {
  const safeUser = sanitizeUser(user);
  const token = signToken({
    sub: safeUser.id,
    email: safeUser.email,
    role: safeUser.role
  });

  return { token, user: safeUser };
}

async function getUserStats(userId) {
  if (mongoose.connection.readyState !== 1) {
    return { totalScans: 0, dangerousCount: 0, suspiciousCount: 0, safeCount: 0, bookmarkedCount: 0 };
  }

  const objectId = new mongoose.Types.ObjectId(userId);
  const [summary] = await ScanLog.aggregate([
    { $match: { userId: objectId } },
    {
      $group: {
        _id: null,
        totalScans: { $sum: 1 },
        dangerousCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Dangerous'] }, 1, 0] }
        },
        suspiciousCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Suspicious'] }, 1, 0] }
        },
        safeCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Safe'] }, 1, 0] }
        },
        bookmarkedCount: {
          $sum: { $cond: [{ $eq: ['$isBookmarked', true] }, 1, 0] }
        },
        avgScore: { $avg: '$score' }
      }
    }
  ]);

  return {
    totalScans: summary?.totalScans || 0,
    dangerousCount: summary?.dangerousCount || 0,
    suspiciousCount: summary?.suspiciousCount || 0,
    safeCount: summary?.safeCount || 0,
    bookmarkedCount: summary?.bookmarkedCount || 0,
    avgScore: Math.round(summary?.avgScore || 0)
  };
}

async function registerUser(payload) {
  ensureDbReady();
  const { error, value } = registerSchema.validate(payload || {});
  if (error) {
    throw new AppError(error.details[0].message, 400);
  }

  const normalizedEmail = value.email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name: value.name,
    email: normalizedEmail,
    passwordHash: hashPassword(value.password),
    role: 'analyst',
    lastLoginAt: new Date()
  });

  return issueAuthResponse(user);
}

async function loginUser(payload) {
  ensureDbReady();
  const { error, value } = loginSchema.validate(payload || {});
  if (error) {
    throw new AppError(error.details[0].message, 400);
  }

  const normalizedEmail = value.email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !verifyPassword(value.password, user.passwordHash)) {
    throw new AppError('Invalid email or password', 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  return issueAuthResponse(user);
}

async function loginDemoUser() {
  ensureDbReady();
  const demoEmail = 'analyst@realitycheck.ai';
  let user = await User.findOne({ email: demoEmail });

  if (!user) {
    user = await User.create({
      name: 'Demo Analyst',
      email: demoEmail,
      passwordHash: hashPassword('RealityCheck#2026'),
      role: 'analyst',
      avatarColor: 'from-cyan-400 to-violet-500',
      lastLoginAt: new Date()
    });
  } else {
    user.lastLoginAt = new Date();
    await user.save();
  }

  return issueAuthResponse(user);
}

async function getCurrentProfile(userId) {
  ensureDbReady();
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('User account not found', 404);
  }
  const stats = await getUserStats(userId);
  return {
    user: sanitizeUser(user),
    stats
  };
}

async function updateProfile(userId, payload) {
  ensureDbReady();
  const { error, value } = updateProfileSchema.validate(payload || {});
  if (error) {
    throw new AppError(error.details[0].message, 400);
  }

  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError('User account not found', 404);
  }

  if (value.name) {
    user.name = value.name;
  }

  if (value.newPassword) {
    if (!value.currentPassword || !verifyPassword(value.currentPassword, user.passwordHash)) {
      throw new AppError('Current password is incorrect', 400);
    }
    user.passwordHash = hashPassword(value.newPassword);
  }

  await user.save();
  return { user: sanitizeUser(user) };
}

module.exports = {
  registerUser,
  loginUser,
  loginDemoUser,
  getCurrentProfile,
  updateProfile
};

