const Bid = require('../models/Bid');
const Project = require('../models/Project');
const Chat = require('../models/Chat');
const Transaction = require('../models/Transaction');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/bids/project/:projectId
 * Freelancer submits a bid with custom proposal & optional portfolio samples.
 */
exports.submitBid = async (req, res, next) => {
  try {
    const { amount, deliveryDuration, coverLetter, attachedPortfolioItems } = req.body;
    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    if (project.status !== 'open') {
      return res.status(400).json({ success: false, message: 'Bidding is closed for this project' });
    }
    if (project.client.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot bid on your own project' });
    }
    if (!amount || !deliveryDuration || !coverLetter) {
      return res.status(400).json({
        success: false,
        message: 'Bid amount, delivery duration, and proposal cover letter are required',
      });
    }

    const existingBid = await Bid.findOne({ project: project._id, freelancer: req.user._id });
    if (existingBid) {
      return res.status(400).json({ success: false, message: 'You have already submitted a proposal for this project' });
    }

    const bid = await Bid.create({
      project: project._id,
      freelancer: req.user._id,
      amount: Number(amount),
      deliveryDuration,
      coverLetter,
      attachedPortfolioItems: Array.isArray(attachedPortfolioItems) ? attachedPortfolioItems : [],
    });

    project.bidCount += 1;
    await project.save();

    await createNotification({
      recipient: project.client,
      type: 'bid_received',
      title: 'New Proposal Received',
      message: `${req.user.name} submitted a proposal ($${amount}) for "${project.title}".`,
      link: `/projects/${project._id}`,
    });

    const populated = await bid.populate('freelancer', 'name title avatar rating reviewCount skills isVerified portfolio');
    res.status(201).json({ success: true, bid: populated });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/bids/project/:projectId
 * Client views all bids on their project; freelancer sees only their own bid.
 */
exports.getProjectBids = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const isOwner = project.client.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    const query = isOwner || isAdmin
      ? { project: project._id }
      : { project: project._id, freelancer: req.user._id };

    const bids = await Bid.find(query)
      .populate('freelancer', 'name title avatar rating reviewCount skills isVerified completedProjects portfolio')
      .sort({ status: 1, createdAt: -1 })
      .lean();

    res.json({ success: true, bids });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/bids/my
 * Freelancer views all their submitted bids.
 */
exports.getMyBids = async (req, res, next) => {
  try {
    const bids = await Bid.find({ freelancer: req.user._id })
      .populate({
        path: 'project',
        select: 'title category budgetMin budgetMax duration status client createdAt',
        populate: { path: 'client', select: 'name company avatar rating' },
      })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, bids });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/bids/:bidId/status
 * Client shortlists, rejects, or accepts a bid.
 * Accepting a bid awards the project, creates an escrow Transaction, and opens a project Chat.
 */
exports.updateBidStatus = async (req, res, next) => {
  try {
    const { status, clientNotes } = req.body; // 'shortlisted' | 'rejected' | 'accepted'
    const bid = await Bid.findById(req.params.bidId).populate('project');

    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    const project = bid.project;
    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the project client can manage bids' });
    }

    if (!['shortlisted', 'rejected', 'accepted'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid bid status' });
    }

    if (clientNotes !== undefined) {
      bid.clientNotes = clientNotes;
    }

    if (status === 'accepted') {
      if (project.status !== 'open') {
        return res.status(400).json({ success: false, message: 'Project has already been awarded' });
      }

      bid.status = 'accepted';
      await bid.save();

      // Reject other pending/shortlisted bids on this project
      await Bid.updateMany(
        { project: project._id, _id: { $ne: bid._id }, status: { $in: ['pending', 'shortlisted'] } },
        { status: 'rejected' }
      );

      project.status = 'in_progress';
      project.selectedFreelancer = bid.freelancer;
      project.selectedBid = bid._id;
      project.agreedAmount = bid.amount;
      await project.save();

      // Create Escrow Transaction (10% platform fee model)
      const platformFee = Math.round(bid.amount * 0.1 * 100) / 100;
      const netAmount = Math.round((bid.amount - platformFee) * 100) / 100;
      await Transaction.create({
        project: project._id,
        client: project.client,
        freelancer: bid.freelancer,
        amount: bid.amount,
        platformFee,
        netAmount,
        type: 'escrow',
        status: 'held',
        referenceId: `FH-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        notes: `Escrow funded for project "${project.title}"`,
      });

      // Ensure a project chat exists between client and selected freelancer
      let chat = await Chat.findOne({
        project: project._id,
        participants: { $all: [project.client, bid.freelancer] },
      });
      if (!chat) {
        chat = await Chat.create({
          project: project._id,
          participants: [project.client, bid.freelancer],
          lastMessage: `Project "${project.title}" awarded! Collaboration chat opened.`,
          lastMessageAt: new Date(),
        });
      }

      await createNotification({
        recipient: bid.freelancer,
        type: 'bid_accepted',
        title: 'Proposal Accepted!',
        message: `Congratulations! Your proposal for "${project.title}" ($${bid.amount}) was accepted.`,
        link: `/projects/${project._id}`,
      });
    } else {
      bid.status = status;
      await bid.save();

      if (status === 'shortlisted') {
        await createNotification({
          recipient: bid.freelancer,
          type: 'bid_shortlisted',
          title: 'Proposal Shortlisted',
          message: `You were shortlisted for "${project.title}".`,
          link: `/projects/${project._id}`,
        });
      }
    }

    const updatedBid = await Bid.findById(bid._id).populate(
      'freelancer',
      'name title avatar rating reviewCount skills isVerified'
    );
    res.json({ success: true, bid: updatedBid });
  } catch (err) {
    next(err);
  }
};
