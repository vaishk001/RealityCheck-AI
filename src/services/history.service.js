const mongoose = require('mongoose');
const ScanLog = require('../models/ScanLog.model');
const AppError = require('../utils/appError');

function clampLimit(value, { min = 1, max = 100, fallback = 20 } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

function buildScopeFilter({ userId, status, bookmarked }) {
  const filter = {};
  if (userId) {
    filter.userId = new mongoose.Types.ObjectId(userId);
  } else {
    filter.userId = null;
  }

  if (status && ['Safe', 'Suspicious', 'Dangerous'].includes(status)) {
    filter.status = status;
  }

  if (String(bookmarked).toLowerCase() === 'true') {
    filter.isBookmarked = true;
  }

  return filter;
}

async function getScanHistory({ limit, userId = null, status, bookmarked } = {}) {
  if (mongoose.connection.readyState !== 1) return [];

  const safeLimit = clampLimit(limit);
  const filter = buildScopeFilter({ userId, status, bookmarked });

  const rows = await ScanLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .select({
      type: 1,
      input: 1,
      score: 1,
      status: 1,
      reasons: 1,
      isBookmarked: 1,
      result: 1,
      telemetry: 1,
      createdAt: 1
    })
    .lean();

  return rows.map((row) => ({
    id: String(row._id),
    type: row.type,
    input: row.input,
    score: row.score,
    status: row.status,
    reasons: row.reasons || [],
    isBookmarked: Boolean(row.isBookmarked),
    result: row.result || null,
    summary: row.telemetry?.summary || row.result?.summary || '',
    createdAt: row.createdAt
  }));
}

async function getScanStats({ userId = null } = {}) {
  if (mongoose.connection.readyState !== 1) {
    return {
      totalScans: 0,
      dangerousCount: 0,
      suspiciousCount: 0,
      safeCount: 0,
      bookmarkedCount: 0,
      avgScore: 0
    };
  }

  const match = userId
    ? { userId: new mongoose.Types.ObjectId(userId) }
    : { userId: null };

  const [agg] = await ScanLog.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalScans: { $sum: 1 },
        dangerousCount: { $sum: { $cond: [{ $eq: ['$status', 'Dangerous'] }, 1, 0] } },
        suspiciousCount: { $sum: { $cond: [{ $eq: ['$status', 'Suspicious'] }, 1, 0] } },
        safeCount: { $sum: { $cond: [{ $eq: ['$status', 'Safe'] }, 1, 0] } },
        bookmarkedCount: { $sum: { $cond: [{ $eq: ['$isBookmarked', true] }, 1, 0] } },
        avgScore: { $avg: '$score' }
      }
    }
  ]);

  return {
    totalScans: agg?.totalScans || 0,
    dangerousCount: agg?.dangerousCount || 0,
    suspiciousCount: agg?.suspiciousCount || 0,
    safeCount: agg?.safeCount || 0,
    bookmarkedCount: agg?.bookmarkedCount || 0,
    avgScore: Math.round(agg?.avgScore || 0)
  };
}

async function getScanById({ scanId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(scanId)) {
    throw new AppError('Invalid scan id', 400);
  }

  const doc = await ScanLog.findById(scanId).lean();
  if (!doc) {
    throw new AppError('Scan record not found', 404);
  }

  if (doc.userId && (!userId || String(doc.userId) !== String(userId))) {
    throw new AppError('You do not have permission to view this scan', 403);
  }

  return {
    id: String(doc._id),
    type: doc.type,
    input: doc.input,
    score: doc.score,
    status: doc.status,
    reasons: doc.reasons || [],
    isBookmarked: Boolean(doc.isBookmarked),
    result: doc.result || {
      score: doc.score,
      status: doc.status,
      summary: doc.telemetry?.summary || '',
      reasons: doc.reasons || [],
      categories: doc.telemetry?.categories || { technical: [], behavioral: [], threatIntel: [] },
      breakdown: {
        ruleScore: doc.telemetry?.ruleScore || 0,
        threatIntelScore: doc.telemetry?.threatIntelScore || 0,
        aiScore: doc.telemetry?.aiScore || 0
      }
    },
    createdAt: doc.createdAt
  };
}

async function toggleBookmark({ scanId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(scanId)) {
    throw new AppError('Invalid scan id', 400);
  }

  const doc = await ScanLog.findOne({ _id: scanId, userId: new mongoose.Types.ObjectId(userId) });
  if (!doc) {
    throw new AppError('Scan record not found', 404);
  }

  doc.isBookmarked = !doc.isBookmarked;
  await doc.save();

  return {
    id: String(doc._id),
    isBookmarked: doc.isBookmarked
  };
}

async function deleteScan({ scanId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(scanId)) {
    throw new AppError('Invalid scan id', 400);
  }

  const deleted = await ScanLog.findOneAndDelete({
    _id: scanId,
    userId: new mongoose.Types.ObjectId(userId)
  }).lean();

  if (!deleted) {
    throw new AppError('Scan record not found', 404);
  }

  return { deleted: true, id: String(deleted._id) };
}

module.exports = {
  getScanHistory,
  getScanStats,
  getScanById,
  toggleBookmark,
  deleteScan
};
