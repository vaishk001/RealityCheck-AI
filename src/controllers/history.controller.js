const historyService = require('../services/history.service');

async function getHistory(req, res, next) {
  try {
    const { limit, status, bookmarked } = req.query;
    const history = await historyService.getScanHistory({
      limit,
      status,
      bookmarked,
      userId: req.user?.id || null
    });
    res.status(200).json(history);
  } catch (error) {
    next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const stats = await historyService.getScanStats({
      userId: req.user?.id || null
    });
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

async function getHistoryItem(req, res, next) {
  try {
    const item = await historyService.getScanById({
      scanId: req.params.id,
      userId: req.user?.id || null
    });
    res.status(200).json(item);
  } catch (error) {
    next(error);
  }
}

async function toggleBookmark(req, res, next) {
  try {
    const updated = await historyService.toggleBookmark({
      scanId: req.params.id,
      userId: req.user.id
    });
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

async function deleteHistoryItem(req, res, next) {
  try {
    const result = await historyService.deleteScan({
      scanId: req.params.id,
      userId: req.user.id
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getHistory,
  getStats,
  getHistoryItem,
  toggleBookmark,
  deleteHistoryItem
};
