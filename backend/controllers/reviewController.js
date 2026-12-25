const Review = require('../models/Review');
const Project = require('../models/Project');
const User = require('../models/User');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/reviews
 * Leave a rating & review on a completed project (Client -> Freelancer or Freelancer -> Client).
 */
exports.createReview = async (req, res, next) => {
  try {
    const { projectId, rating, comment } = req.body;
    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    if (project.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Reviews can only be posted after project completion' });
    }

    const isClient = project.client.toString() === req.user._id.toString();
    const isFreelancer =
      project.selectedFreelancer && project.selectedFreelancer.toString() === req.user._id.toString();

    if (!isClient && !isFreelancer) {
      return res.status(403).json({ success: false, message: 'Only project participants can submit a review' });
    }

    const revieweeId = isClient ? project.selectedFreelancer : project.client;
    const existing = await Review.findOne({ project: project._id, reviewer: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this project' });
    }

    const review = await Review.create({
      project: project._id,
      reviewer: req.user._id,
      reviewee: revieweeId,
      rating: Number(rating),
      comment,
      reviewerRole: isClient ? 'client' : 'freelancer',
    });

    // Recalculate average rating for reviewee
    const allReviews = await Review.find({ reviewee: revieweeId });
    const avg = allReviews.reduce((acc, r) => acc + r.rating, 0) / allReviews.length;
    await User.findByIdAndUpdate(revieweeId, {
      rating: Math.round(avg * 10) / 10,
      reviewCount: allReviews.length,
    });

    await createNotification({
      recipient: revieweeId,
      type: 'review_received',
      title: `New ${rating}-Star Review`,
      message: `${req.user.name} left a ${rating}/5 review on "${project.title}".`,
      link: `/freelancers/${revieweeId}`,
    });

    const populated = await review.populate('reviewer', 'name avatar role company');
    res.status(201).json({ success: true, review: populated });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reviews/user/:userId
 */
exports.getUserReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate('reviewer', 'name avatar role company')
      .populate('project', 'title category')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
};
