const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    attachments: [
      {
        originalName: String,
        filename: String,
        path: String,
        mimetype: String,
      },
    ],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isFlagged: { type: Boolean, default: false },
    moderationReason: { type: String, default: '' },
  },
  { timestamps: true }
);

// Compound index for fast paginated chat history loading
messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ isFlagged: 1 });

module.exports = mongoose.model('Message', messageSchema);
