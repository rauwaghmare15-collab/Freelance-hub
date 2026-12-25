const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    lastMessage: { type: String, trim: true, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1, lastMessageAt: -1 });
chatSchema.index({ project: 1, participants: 1 });

module.exports = mongoose.model('Chat', chatSchema);
