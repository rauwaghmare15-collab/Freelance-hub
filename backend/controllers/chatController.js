const Chat = require('../models/Chat');
const Message = require('../models/Message');
const Project = require('../models/Project');
const { checkContentModeration } = require('../utils/moderation');
const { createNotification, getSocketIO } = require('../services/notificationService');

/**
 * GET /api/chats
 * List all chats for the logged-in user.
 */
exports.getMyChats = async (req, res, next) => {
  try {
    const chats = await Chat.find({ participants: req.user._id })
      .populate('project', 'title status budgetMin budgetMax')
      .populate('participants', 'name avatar role title company isVerified')
      .sort({ lastMessageAt: -1 })
      .lean();

    res.json({ success: true, chats });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/chats/initiate
 * Start or retrieve a chat for a project between current user and target user.
 */
exports.initiateChat = async (req, res, next) => {
  try {
    const { projectId, recipientId } = req.body;
    if (!projectId || !recipientId) {
      return res.status(400).json({ success: false, message: 'projectId and recipientId are required' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    let chat = await Chat.findOne({
      project: projectId,
      participants: { $all: [req.user._id, recipientId] },
    })
      .populate('project', 'title status')
      .populate('participants', 'name avatar role title company isVerified');

    if (!chat) {
      chat = await Chat.create({
        project: projectId,
        participants: [req.user._id, recipientId],
        lastMessage: `Started conversation about "${project.title}"`,
        lastMessageAt: new Date(),
      });
      chat = await Chat.findById(chat._id)
        .populate('project', 'title status')
        .populate('participants', 'name avatar role title company isVerified');
    }

    res.json({ success: true, chat });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/chats/:chatId/messages?page=1&limit=30
 * Paginated chat history loading (newest pages loaded cleanly, returned chronological).
 */
exports.getChatMessages = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    const isParticipant = chat.participants.some((p) => p.toString() === req.user._id.toString());
    if (!isParticipant && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied to this conversation' });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(5, parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const [messagesDesc, total] = await Promise.all([
      Message.find({ chat: chat._id })
        .populate('sender', 'name avatar role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments({ chat: chat._id }),
    ]);

    res.json({
      success: true,
      messages: messagesDesc.reverse(),
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        hasMore: skip + messagesDesc.length < total,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/chats/:chatId/messages
 * Send message with optional attachment & automated moderation check, emit over Socket.IO.
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { content } = req.body;
    const chat = await Chat.findById(req.params.chatId).populate('project', 'title');
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    const isParticipant = chat.participants.some((p) => p.toString() === req.user._id.toString());
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Access denied to this conversation' });
    }

    const attachments = (req.files || []).map((f) => ({
      originalName: f.originalname,
      filename: f.filename,
      path: `/uploads/${f.filename}`,
      mimetype: f.mimetype,
    }));

    if (!content && attachments.length === 0) {
      return res.status(400).json({ success: false, message: 'Message text or attachment is required' });
    }

    const mod = checkContentModeration(content || '');

    const message = await Message.create({
      chat: chat._id,
      sender: req.user._id,
      content: content || 'Sent an attachment',
      attachments,
      readBy: [req.user._id],
      isFlagged: mod.isFlagged,
      moderationReason: mod.reason,
    });

    chat.lastMessage = content ? content.slice(0, 120) : 'Sent an attachment';
    chat.lastMessageAt = new Date();
    await chat.save();

    const populatedMessage = await Message.findById(message._id).populate('sender', 'name avatar role');

    const io = getSocketIO();
    if (io) {
      io.to(`chat:${chat._id.toString()}`).emit('chat:message', populatedMessage);
      chat.participants.forEach((participantId) => {
        if (participantId.toString() !== req.user._id.toString()) {
          io.to(`user:${participantId.toString()}`).emit('chat:updated', {
            chatId: chat._id,
            lastMessage: chat.lastMessage,
            lastMessageAt: chat.lastMessageAt,
          });
        }
      });
    }

    // Notify other participants
    const others = chat.participants.filter((p) => p.toString() !== req.user._id.toString());
    await Promise.all(
      others.map((recipient) =>
        createNotification({
          recipient,
          type: 'new_message',
          title: `New message from ${req.user.name}`,
          message: `${chat.project?.title ? `[${chat.project.title}] ` : ''}${(content || 'Attachment').slice(0, 80)}`,
          link: `/chat?chatId=${chat._id}`,
        })
      )
    );

    res.status(201).json({ success: true, message: populatedMessage });
  } catch (err) {
    next(err);
  }
};
