const mongoose = require('mongoose');

const fileAttachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    path: { type: String, required: true },
    mimetype: { type: String },
    size: { type: Number },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const submissionSchema = new mongoose.Schema(
  {
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    files: [fileAttachmentSchema],
    status: {
      type: String,
      enum: ['pending_review', 'approved', 'revision_requested'],
      default: 'pending_review',
    },
    clientFeedback: { type: String, trim: true, default: '' },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Project title is required'], trim: true, maxlength: 150 },
    description: { type: String, required: [true, 'Project description is required'], trim: true, maxlength: 5000 },
    category: {
      type: String,
      required: true,
      enum: [
        'Graphic Design',
        'Web Development',
        'Mobile Development',
        'UI/UX Design',
        'Content Writing',
        'Digital Marketing',
        'Data & Analytics',
        'Video & Animation',
        'Other',
      ],
      default: 'Web Development',
    },
    skillsRequired: [{ type: String, trim: true }],
    budgetType: { type: String, enum: ['fixed', 'hourly'], default: 'fixed' },
    budgetMin: { type: Number, required: true, min: 1 },
    budgetMax: { type: Number, required: true, min: 1 },
    duration: { type: String, required: true, trim: true, default: '2 weeks' },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    selectedFreelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    selectedBid: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid', default: null },
    agreedAmount: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'submitted', 'revision_requested', 'completed', 'disputed', 'cancelled'],
      default: 'open',
    },
    referenceFiles: [fileAttachmentSchema],
    submissions: [submissionSchema],
    bidCount: { type: Number, default: 0, min: 0 },
    isModeratedFlag: { type: Boolean, default: false },
    moderationReason: { type: String, trim: true, default: '' },
    deadline: { type: Date },
  },
  { timestamps: true }
);

// Optimized MongoDB indexes for fast project searches, category filtering, and pagination
projectSchema.index({ status: 1, category: 1, createdAt: -1 });
projectSchema.index({ client: 1, status: 1 });
projectSchema.index({ selectedFreelancer: 1, status: 1 });
projectSchema.index({ skillsRequired: 1 });
projectSchema.index({ budgetMin: 1, budgetMax: 1 });
projectSchema.index({ title: 'text', description: 'text', skillsRequired: 'text' });

module.exports = mongoose.model('Project', projectSchema);
