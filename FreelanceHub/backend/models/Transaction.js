const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 },
    platformFee: { type: Number, default: 0, min: 0 },
    netAmount: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ['escrow', 'release', 'refund'],
      default: 'escrow',
    },
    status: {
      type: String,
      enum: ['pending', 'held', 'completed', 'flagged', 'refunded'],
      default: 'held',
    },
    paymentMethod: { type: String, default: 'FreelanceHub Escrow' },
    referenceId: { type: String, required: true, unique: true },
    notes: { type: String, trim: true, default: '' },
    reviewedByAdmin: { type: Boolean, default: false },
    adminNotes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ client: 1, createdAt: -1 });
transactionSchema.index({ freelancer: 1, createdAt: -1 });
transactionSchema.index({ project: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
