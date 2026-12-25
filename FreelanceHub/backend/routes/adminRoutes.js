const express = require('express');
const router = express.Router();
const {
  getAnalytics,
  getAllUsers,
  moderateUser,
  getAllDisputes,
  resolveDispute,
  getAllTransactions,
  reviewTransaction,
  getModerationQueue,
  clearFlaggedMessage,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/users', getAllUsers);
router.patch('/users/:id/verify', moderateUser);
router.get('/disputes', getAllDisputes);
router.patch('/disputes/:id/resolve', resolveDispute);
router.get('/transactions', getAllTransactions);
router.patch('/transactions/:id/review', reviewTransaction);
router.get('/moderation', getModerationQueue);
router.patch('/moderation/message/:id/clear', clearFlaggedMessage);

module.exports = router;
