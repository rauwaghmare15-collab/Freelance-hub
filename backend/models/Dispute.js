const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    againstUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: {
      type: String,
      required: true,
      enum: ['Scope Mismatch', 'Missed Deadline', 'Quality Issue', 'Payment Issue', 'Communication Issue', 'Other'],
    },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['open', 'under_review', 'resolved_client', 'resolved_freelancer', 'dismissed'],
      default: 'open',
    },
    adminResolution: { type: String, trim: true, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ project: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
