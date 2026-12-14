const express = require('express');
const {
  getHistory,
  getStats,
  getHistoryItem,
  toggleBookmark,
  deleteHistoryItem
} = require('../controllers/history.controller');
const { optionalAuth, requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

// GET /api/history?limit=20&status=Dangerous&bookmarked=true
router.get('/history', optionalAuth, getHistory);
router.get('/history/stats', optionalAuth, getStats);
router.get('/history/:id', optionalAuth, getHistoryItem);
router.patch('/history/:id/bookmark', requireAuth, toggleBookmark);
router.delete('/history/:id', requireAuth, deleteHistoryItem);

module.exports = router;
