const express = require('express');
const router = express.Router();
const {
  submitBid,
  getProjectBids,
  getMyBids,
  updateBidStatus,
} = require('../controllers/bidController');
const { protect, authorize } = require('../middleware/auth');

router.get('/my', protect, authorize('freelancer'), getMyBids);
router.get('/project/:projectId', protect, getProjectBids);
router.post('/project/:projectId', protect, authorize('freelancer'), submitBid);
router.patch('/:bidId/status', protect, authorize('client'), updateBidStatus);

module.exports = router;
