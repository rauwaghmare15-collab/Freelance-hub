const express = require('express');
const router = express.Router();
const {
  getFreelancers,
  getUserProfile,
  updateProfile,
  addPortfolioItem,
  deletePortfolioItem,
  submitOnboardingVerification,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/freelancers', getFreelancers);
router.put('/me/profile', protect, upload.single('avatar'), updateProfile);
router.post('/me/portfolio', protect, upload.single('file'), addPortfolioItem);
router.delete('/me/portfolio/:itemId', protect, deletePortfolioItem);
router.post('/me/verify-onboarding', protect, submitOnboardingVerification);
router.get('/:id', getUserProfile);

module.exports = router;
