const express = require('express');
const router = express.Router();
const { createDispute, getMyDisputes } = require('../controllers/disputeController');
const { protect } = require('../middleware/auth');

router.get('/my', protect, getMyDisputes);
router.post('/', protect, createDispute);

module.exports = router;
