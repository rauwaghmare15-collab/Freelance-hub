const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: [true, 'Bid amount is required'], min: 1 },
    deliveryDuration: { type: String, required: [true, 'Estimated duration is required'], trim: true },
    coverLetter: { type: String, required: [true, 'Proposal details are required'], trim: true, maxlength: 3000 },
    attachedPortfolioItems: [
      {
        title: String,
        description: String,
        fileUrl: String,
        externalUrl: String,
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending',
    },
    clientNotes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

// One bid per freelancer per project, plus fast lookups
bidSchema.index({ project: 1, freelancer: 1 }, { unique: true });
bidSchema.index({ project: 1, status: 1, createdAt: -1 });
bidSchema.index({ freelancer: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Bid', bidSchema);
