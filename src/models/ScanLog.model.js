const mongoose = require('mongoose');

const ScanLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    type: {
      type: String,
      enum: ['url', 'text', 'file', 'email'],
      required: true
    },
    input: {
      type: String,
      required: true
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    status: {
      type: String,
      enum: ['Safe', 'Suspicious', 'Dangerous'],
      required: true
    },
    reasons: {
      type: [String],
      default: []
    },
    isBookmarked: {
      type: Boolean,
      default: false,
      index: true
    },
    result: {
      type: Object,
      default: null
    },
    telemetry: {
      type: Object,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

ScanLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ScanLog', ScanLogSchema);
