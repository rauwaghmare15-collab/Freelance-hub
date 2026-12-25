const express = require('express');
const router = express.Router();
const { getMyTransactions } = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

router.get('/my', protect, getMyTransactions);

module.exports = router;
