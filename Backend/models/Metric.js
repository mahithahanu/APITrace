const mongoose = require('mongoose');

const metricSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    method: {
      type: String,
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
    },
    statusCode: {
      type: Number,
      required: true,
    },
    responseTime: {
      type: Number,
      required: true,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
    errorMessage: {
      type: String,
    },
  },
  { timestamps: true }
);

metricSchema.index({ projectId: 1, timestamp: -1 });

module.exports = mongoose.model('Metric', metricSchema);
