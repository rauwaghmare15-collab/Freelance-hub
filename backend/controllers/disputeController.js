const Dispute = require('../models/Dispute');
const Project = require('../models/Project');
const User = require('../models/User');
const { createNotification } = require('../services/notificationService');

exports.createDispute = async (req, res, next) => {
  try {
    const { projectId, reason, description } = req.body;
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const isClient = project.client.toString() === req.user._id.toString();
    const isFreelancer =
      project.selectedFreelancer && project.selectedFreelancer.toString() === req.user._id.toString();

    if (!isClient && !isFreelancer) {
      return res.status(403).json({ success: false, message: 'Only project participants can raise a dispute' });
    }

    if (!project.selectedFreelancer) {
      return res.status(400).json({ success: false, message: 'Cannot dispute an unassigned project' });
    }

    const againstUser = isClient ? project.selectedFreelancer : project.client;

    const dispute = await Dispute.create({
      project: project._id,
      raisedBy: req.user._id,
      againstUser,
      reason,
      description,
    });

    project.status = 'disputed';
    await project.save();

    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all([
      createNotification({
        recipient: againstUser,
        type: 'dispute_update',
        title: 'Dispute Raised on Project',
        message: `${req.user.name} raised a dispute on "${project.title}" (${reason}).`,
        link: `/projects/${project._id}`,
      }),
      ...admins.map((admin) =>
        createNotification({
          recipient: admin._id,
          type: 'dispute_update',
          title: 'New Platform Dispute',
          message: `Dispute opened for "${project.title}" by ${req.user.name}.`,
          link: '/admin',
        })
      ),
    ]);

    res.status(201).json({ success: true, dispute });
  } catch (err) {
    next(err);
  }
};

exports.getMyDisputes = async (req, res, next) => {
  try {
    const disputes = await Dispute.find({
      $or: [{ raisedBy: req.user._id }, { againstUser: req.user._id }],
    })
      .populate('project', 'title status agreedAmount')
      .populate('raisedBy', 'name role')
      .populate('againstUser', 'name role')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, disputes });
  } catch (err) {
    next(err);
  }
};
