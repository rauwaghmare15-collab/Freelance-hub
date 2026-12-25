const express = require('express');
const router = express.Router();
const {
  getProjects,
  getMyProjects,
  getProjectById,
  createProject,
  submitWork,
  reviewSubmission,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', getProjects);
router.get('/my', protect, getMyProjects);
router.get('/:id', getProjectById);
router.post('/', protect, authorize('client'), upload.array('referenceFiles', 5), createProject);
router.post('/:id/submit', protect, authorize('freelancer'), upload.array('files', 5), submitWork);
router.post('/:id/review-submission', protect, authorize('client'), reviewSubmission);

module.exports = router;
