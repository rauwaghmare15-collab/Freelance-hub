const express = require('express');
const router = express.Router();
const {
  getMyChats,
  initiateChat,
  getChatMessages,
  sendMessage,
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', protect, getMyChats);
router.post('/initiate', protect, initiateChat);
router.get('/:chatId/messages', protect, getChatMessages);
router.post('/:chatId/messages', protect, upload.array('attachments', 3), sendMessage);

module.exports = router;
