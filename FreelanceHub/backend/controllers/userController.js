const User = require('../models/User');
const Review = require('../models/Review');
const Project = require('../models/Project');
const { createNotification } = require('../services/notificationService');

/**
 * GET /api/users/freelancers
 * Paginated, searchable, skill- & rating-filterable freelancer directory.
 */
exports.getFreelancers = async (req, res, next) => {
  try {
    const {
      search = '',
      skill = '',
      minRating = 0,
      verifiedOnly = 'false',
      page = 1,
      limit = 9,
    } = req.query;

    const query = { role: 'freelancer', isSuspended: false };

    if (verifiedOnly === 'true') {
      query.isVerified = true;
    }
    if (Number(minRating) > 0) {
      query.rating = { $gte: Number(minRating) };
    }
    if (skill.trim()) {
      query.skills = { $regex: skill.trim(), $options: 'i' };
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { title: regex },
        { bio: regex },
        { skills: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [freelancers, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ isVerified: -1, rating: -1, completedProjects: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      freelancers,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id
 * Public profile + portfolio + reviews + completed project count.
 */
exports.getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const reviews = await Review.find({ reviewee: user._id })
      .populate('reviewer', 'name avatar role company')
      .populate('project', 'title category')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const recentProjects = await Project.find(
      user.role === 'client' ? { client: user._id } : { selectedFreelancer: user._id, status: 'completed' }
    )
      .select('title category budgetMin budgetMax status createdAt')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    res.json({ success: true, user, reviews, recentProjects });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/me/profile
 * Update personal profile, skills, hourlyRate, bio, company.
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, title, company, bio, skills, hourlyRate, location } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (title !== undefined) user.title = title;
    if (company !== undefined) user.company = company;
    if (bio !== undefined) user.bio = bio;
    if (location !== undefined) user.location = location;
    if (hourlyRate !== undefined) user.hourlyRate = Number(hourlyRate) || 0;

    if (skills !== undefined) {
      user.skills = Array.isArray(skills)
        ? skills.map((s) => s.trim()).filter(Boolean)
        : typeof skills === 'string'
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    }

    if (req.file) {
      user.avatar = `/uploads/${req.file.filename}`;
    }

    await user.save();
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users/me/portfolio
 * Add a portfolio item (with optional uploaded sample file).
 */
exports.addPortfolioItem = async (req, res, next) => {
  try {
    const { title, description, category, externalUrl } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: 'Portfolio item title is required' });
    }

    const user = await User.findById(req.user._id);
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl || '';

    user.portfolio.unshift({
      title,
      description: description || '',
      category: category || 'General',
      fileUrl,
      externalUrl: externalUrl || '',
    });

    await user.save();
    res.status(201).json({ success: true, portfolio: user.portfolio });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/users/me/portfolio/:itemId
 */
exports.deletePortfolioItem = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.portfolio = user.portfolio.filter((item) => item._id.toString() !== req.params.itemId);
    await user.save();
    res.json({ success: true, portfolio: user.portfolio });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users/me/verify-onboarding
 * User submits onboarding verification request (auto-marks verified if profile is complete or queues for admin).
 */
exports.submitOnboardingVerification = async (req, res, next) => {
  try {
    const { verificationNotes } = req.body;
    const user = await User.findById(req.user._id);
    user.verificationNotes = verificationNotes || 'Onboarding identity & skill verification submitted';

    // If user has a bio & title, notify admins and keep pending or allow admin review
    await user.save();

    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          recipient: admin._id,
          type: 'system',
          title: 'Verification Request',
          message: `${user.name} (${user.role}) submitted onboarding verification.`,
          link: '/admin',
        })
      )
    );

    res.json({
      success: true,
      message: 'Verification request submitted for admin review.',
      user,
    });
  } catch (err) {
    next(err);
  }
};
