const Project = require('../models/Project');
const Bid = require('../models/Bid');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { checkContentModeration } = require('../utils/moderation');
const { createNotification } = require('../services/notificationService');

/**
 * GET /api/projects
 * Browse & filter active projects with pagination and MongoDB text/regex search.
 */
exports.getProjects = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      status = 'open',
      minBudget = 0,
      maxBudget = 0,
      skill = '',
      page = 1,
      limit = 8,
    } = req.query;

    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (category && category !== 'All') {
      query.category = category;
    }
    if (Number(minBudget) > 0) {
      query.budgetMax = { $gte: Number(minBudget) };
    }
    if (Number(maxBudget) > 0) {
      query.budgetMin = { $lte: Number(maxBudget) };
    }
    if (skill.trim()) {
      query.skillsRequired = { $regex: skill.trim(), $options: 'i' };
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { skillsRequired: regex },
        { category: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 8));
    const skip = (pageNum - 1) * limitNum;

    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate('client', 'name company avatar rating reviewCount isVerified')
        .populate('selectedFreelancer', 'name avatar rating title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Project.countDocuments(query),
    ]);

    res.json({
      success: true,
      projects,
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
 * GET /api/projects/my
 * Get projects owned by Client or assigned to Freelancer.
 */
exports.getMyProjects = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'client'
        ? { client: req.user._id }
        : req.user.role === 'freelancer'
        ? { selectedFreelancer: req.user._id }
        : {};

    const projects = await Project.find(filter)
      .populate('client', 'name company avatar rating isVerified')
      .populate('selectedFreelancer', 'name title avatar rating isVerified')
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, projects });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/projects/:id
 */
exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('client', 'name company avatar rating reviewCount isVerified location bio')
      .populate('selectedFreelancer', 'name title avatar rating reviewCount isVerified skills')
      .populate('submissions.freelancer', 'name avatar title');

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    res.json({ success: true, project });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/projects
 * Client posts a new project with description, duration, pricing, and optional reference files.
 */
exports.createProject = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      skillsRequired,
      budgetType,
      budgetMin,
      budgetMax,
      duration,
      deadline,
    } = req.body;

    if (!title || !description || !budgetMin || !budgetMax) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and budget range are required',
      });
    }

    const parsedSkills = Array.isArray(skillsRequired)
      ? skillsRequired
      : typeof skillsRequired === 'string'
      ? skillsRequired.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const modCheck = checkContentModeration(`${title} ${description}`);

    const referenceFiles = (req.files || []).map((f) => ({
      originalName: f.originalname,
      filename: f.filename,
      path: `/uploads/${f.filename}`,
      mimetype: f.mimetype,
      size: f.size,
    }));

    const project = await Project.create({
      title,
      description,
      category: category || 'Web Development',
      skillsRequired: parsedSkills,
      budgetType: budgetType || 'fixed',
      budgetMin: Number(budgetMin),
      budgetMax: Number(budgetMax),
      duration: duration || '2 weeks',
      deadline: deadline || undefined,
      client: req.user._id,
      referenceFiles,
      isModeratedFlag: modCheck.isFlagged,
      moderationReason: modCheck.reason,
    });

    const populated = await project.populate('client', 'name company avatar rating isVerified');
    res.status(201).json({ success: true, project: populated });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/projects/:id/submit
 * Selected freelancer uploads completed project files & delivery notes.
 */
exports.submitWork = async (req, res, next) => {
  try {
    const { message } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (!project.selectedFreelancer || project.selectedFreelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the assigned freelancer can submit work' });
    }

    if (!['in_progress', 'revision_requested', 'submitted'].includes(project.status)) {
      return res.status(400).json({ success: false, message: 'Project is not in an active deliverable state' });
    }

    const files = (req.files || []).map((f) => ({
      originalName: f.originalname,
      filename: f.filename,
      path: `/uploads/${f.filename}`,
      mimetype: f.mimetype,
      size: f.size,
    }));

    if (!message && files.length === 0) {
      return res.status(400).json({ success: false, message: 'Provide delivery notes or upload at least one file' });
    }

    project.submissions.push({
      freelancer: req.user._id,
      message: message || 'Completed work files uploaded.',
      files,
      status: 'pending_review',
    });
    project.status = 'submitted';
    await project.save();

    await createNotification({
      recipient: project.client,
      type: 'work_submitted',
      title: 'Work Submitted for Review',
      message: `${req.user.name} submitted deliverables for "${project.title}".`,
      link: `/projects/${project._id}`,
    });

    const updated = await Project.findById(project._id)
      .populate('client', 'name company avatar rating isVerified')
      .populate('selectedFreelancer', 'name title avatar rating isVerified')
      .populate('submissions.freelancer', 'name avatar title');

    res.json({ success: true, project: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/projects/:id/review-submission
 * Client reviews submitted work: approve & release escrow payment, or request revisions.
 */
exports.reviewSubmission = async (req, res, next) => {
  try {
    const { action, feedback } = req.body; // action: 'approve' | 'request_revision'
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the project owner can review submissions' });
    }

    if (project.submissions.length === 0) {
      return res.status(400).json({ success: false, message: 'No work submissions to review' });
    }

    const latestSubmission = project.submissions[project.submissions.length - 1];
    latestSubmission.clientFeedback = feedback || '';
    latestSubmission.reviewedAt = new Date();

    if (action === 'approve') {
      latestSubmission.status = 'approved';
      project.status = 'completed';
      await project.save();

      // Release held escrow transaction to freelancer
      const escrowTx = await Transaction.findOne({ project: project._id, status: 'held' });
      if (escrowTx) {
        escrowTx.status = 'completed';
        escrowTx.type = 'release';
        escrowTx.notes = `Escrow released upon client approval of "${project.title}"`;
        await escrowTx.save();

        await Promise.all([
          User.findByIdAndUpdate(project.selectedFreelancer, {
            $inc: { completedProjects: 1, totalEarnings: escrowTx.netAmount },
          }),
          User.findByIdAndUpdate(project.client, {
            $inc: { completedProjects: 1, totalSpent: escrowTx.amount },
          }),
        ]);
      } else {
        await User.findByIdAndUpdate(project.selectedFreelancer, {
          $inc: { completedProjects: 1 },
        });
      }

      await createNotification({
        recipient: project.selectedFreelancer,
        type: 'payment_released',
        title: 'Work Approved & Payment Released!',
        message: `Client approved your work on "${project.title}" and released payment.`,
        link: `/projects/${project._id}`,
      });
    } else if (action === 'request_revision') {
      latestSubmission.status = 'revision_requested';
      project.status = 'revision_requested';
      await project.save();

      await createNotification({
        recipient: project.selectedFreelancer,
        type: 'revision_requested',
        title: 'Revision Requested',
        message: `Client requested revisions on "${project.title}": ${feedback || 'See project details.'}`,
        link: `/projects/${project._id}`,
      });
    } else {
      return res.status(400).json({ success: false, message: 'Invalid action. Use approve or request_revision.' });
    }

    const updated = await Project.findById(project._id)
      .populate('client', 'name company avatar rating isVerified')
      .populate('selectedFreelancer', 'name title avatar rating isVerified')
      .populate('submissions.freelancer', 'name avatar title');

    res.json({ success: true, project: updated });
  } catch (err) {
    next(err);
  }
};
