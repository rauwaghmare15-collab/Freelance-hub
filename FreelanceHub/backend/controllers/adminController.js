const User = require('../models/User');
const Project = require('../models/Project');
const Bid = require('../models/Bid');
const Transaction = require('../models/Transaction');
const Dispute = require('../models/Dispute');
const Message = require('../models/Message');
const logger = require('../utils/logger');
const { createNotification } = require('../services/notificationService');

/**
 * GET /api/admin/analytics
 * Platform analytics summary + chart series for Recharts.
 */
exports.getAnalytics = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalClients,
      totalFreelancers,
      pendingVerifications,
      totalProjects,
      openProjects,
      completedProjects,
      disputedProjects,
      totalBids,
      openDisputes,
      flaggedMessages,
      transactions,
      projectsByCategoryAgg,
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'client' }),
      User.countDocuments({ role: 'freelancer' }),
      User.countDocuments({ verificationStatus: 'pending', role: { $ne: 'admin' } }),
      Project.countDocuments(),
      Project.countDocuments({ status: 'open' }),
      Project.countDocuments({ status: 'completed' }),
      Project.countDocuments({ status: 'disputed' }),
      Bid.countDocuments(),
      Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
      Message.countDocuments({ isFlagged: true }),
      Transaction.find().sort({ createdAt: 1 }).lean(),
      Project.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const totalVolume = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    const totalPlatformFees = transactions
      .filter((t) => t.status === 'completed')
      .reduce((sum, t) => sum + (t.platformFee || 0), 0);
    const heldEscrow = transactions
      .filter((t) => t.status === 'held')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    // Group transaction volume by month for Recharts
    const monthlyMap = {};
    transactions.forEach((tx) => {
      const d = new Date(tx.createdAt);
      const key = `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
      if (!monthlyMap[key]) {
        monthlyMap[key] = { month: key, volume: 0, fees: 0, count: 0 };
      }
      monthlyMap[key].volume += tx.amount || 0;
      monthlyMap[key].fees += tx.status === 'completed' ? tx.platformFee || 0 : 0;
      monthlyMap[key].count += 1;
    });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalClients,
        totalFreelancers,
        pendingVerifications,
        totalProjects,
        openProjects,
        completedProjects,
        disputedProjects,
        totalBids,
        openDisputes,
        flaggedMessages,
        totalVolume,
        totalPlatformFees: Math.round(totalPlatformFees * 100) / 100,
        heldEscrow,
      },
      charts: {
        projectsByCategory: projectsByCategoryAgg.map((c) => ({ name: c._id, count: c.count })),
        revenueTimeline: Object.values(monthlyMap),
        projectStatusBreakdown: [
          { name: 'Open', value: openProjects },
          { name: 'Completed', value: completedProjects },
          { name: 'In Progress / Review', value: Math.max(0, totalProjects - openProjects - completedProjects - disputedProjects) },
          { name: 'Disputed', value: disputedProjects },
        ],
      },
      recentErrors: logger.getRecentErrors(15),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/users
 */
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } })
      .select('-password')
      .sort({ verificationStatus: 1, createdAt: -1 })
      .lean();
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/users/:id/verify
 * Verify, reject, or toggle suspension for a user.
 */
exports.moderateUser = async (req, res, next) => {
  try {
    const { verificationStatus, isSuspended, suspensionReason } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (verificationStatus && ['pending', 'verified', 'rejected'].includes(verificationStatus)) {
      user.verificationStatus = verificationStatus;
      user.isVerified = verificationStatus === 'verified';

      await createNotification({
        recipient: user._id,
        type: 'account_verified',
        title: `Verification ${verificationStatus.toUpperCase()}`,
        message:
          verificationStatus === 'verified'
            ? 'Your FreelanceHub account has been verified by an administrator!'
            : `Your account verification status is now: ${verificationStatus}.`,
        link: '/profile',
      });
    }

    if (typeof isSuspended === 'boolean') {
      user.isSuspended = isSuspended;
      user.suspensionReason = isSuspended ? suspensionReason || 'Policy violation' : '';
    }

    await user.save();
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/disputes
 */
exports.getAllDisputes = async (req, res, next) => {
  try {
    const disputes = await Dispute.find()
      .populate('project', 'title status agreedAmount')
      .populate('raisedBy', 'name email role')
      .populate('againstUser', 'name email role')
      .populate('resolvedBy', 'name')
      .sort({ status: 1, createdAt: -1 })
      .lean();
    res.json({ success: true, disputes });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/disputes/:id/resolve
 * Resolve a dispute in favor of client (refund), freelancer (release), or dismiss.
 */
exports.resolveDispute = async (req, res, next) => {
  try {
    const { status, adminResolution } = req.body;
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({ success: false, message: 'Dispute not found' });
    }

    if (!['under_review', 'resolved_client', 'resolved_freelancer', 'dismissed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid dispute resolution status' });
    }

    dispute.status = status;
    dispute.adminResolution = adminResolution || '';
    if (status !== 'under_review') {
      dispute.resolvedBy = req.user._id;
      dispute.resolvedAt = new Date();
    }
    await dispute.save();

    const project = await Project.findById(dispute.project);
    const escrowTx = await Transaction.findOne({ project: dispute.project, status: { $in: ['held', 'flagged'] } });

    if (project) {
      if (status === 'resolved_client') {
        project.status = 'cancelled';
        if (escrowTx) {
          escrowTx.status = 'refunded';
          escrowTx.type = 'refund';
          escrowTx.reviewedByAdmin = true;
          escrowTx.adminNotes = adminResolution || 'Refunded to client by admin';
          await escrowTx.save();
        }
      } else if (status === 'resolved_freelancer') {
        project.status = 'completed';
        if (escrowTx) {
          escrowTx.status = 'completed';
          escrowTx.type = 'release';
          escrowTx.reviewedByAdmin = true;
          escrowTx.adminNotes = adminResolution || 'Released to freelancer by admin';
          await escrowTx.save();
        }
      } else if (status === 'dismissed') {
        project.status = 'in_progress';
      }
      await project.save();
    }

    await Promise.all([
      createNotification({
        recipient: dispute.raisedBy,
        type: 'dispute_update',
        title: 'Dispute Updated by Admin',
        message: `Dispute status: ${status.replace('_', ' ')}. ${adminResolution || ''}`,
        link: `/projects/${dispute.project}`,
      }),
      createNotification({
        recipient: dispute.againstUser,
        type: 'dispute_update',
        title: 'Dispute Updated by Admin',
        message: `Dispute status: ${status.replace('_', ' ')}. ${adminResolution || ''}`,
        link: `/projects/${dispute.project}`,
      }),
    ]);

    res.json({ success: true, dispute });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/transactions
 */
exports.getAllTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find()
      .populate('project', 'title status')
      .populate('client', 'name email company')
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, transactions });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/transactions/:id/review
 */
exports.reviewTransaction = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;
    const tx = await Transaction.findById(req.params.id);
    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (status && ['pending', 'held', 'completed', 'flagged', 'refunded'].includes(status)) {
      tx.status = status;
    }
    tx.reviewedByAdmin = true;
    if (adminNotes !== undefined) tx.adminNotes = adminNotes;
    await tx.save();

    res.json({ success: true, transaction: tx });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/moderation
 * View flagged messages and flagged projects for content moderation.
 */
exports.getModerationQueue = async (req, res, next) => {
  try {
    const [flaggedMessages, flaggedProjects] = await Promise.all([
      Message.find({ isFlagged: true })
        .populate('sender', 'name email role')
        .populate({ path: 'chat', populate: { path: 'project', select: 'title' } })
        .sort({ createdAt: -1 })
        .lean(),
      Project.find({ isModeratedFlag: true })
        .populate('client', 'name email')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.json({ success: true, flaggedMessages, flaggedProjects });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/moderation/message/:id/clear
 */
exports.clearFlaggedMessage = async (req, res, next) => {
  try {
    const msg = await Message.findByIdAndUpdate(
      req.params.id,
      { isFlagged: false, moderationReason: 'Cleared by admin' },
      { new: true }
    );
    res.json({ success: true, message: msg });
  } catch (err) {
    next(err);
  }
};
