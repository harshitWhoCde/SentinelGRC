const mongoose = require('mongoose');

const controlResultSchema = new mongoose.Schema(
  {
    controlId: {
      type: String,
      required: true
    },
    framework: {
      type: String,
      required: true,
      enum: ['ISO 27001:2022', 'DPDPA']
    },
    title: {
      type: String,
      required: true
    },
    description: {
      type: String,
      default: ''
    },
    severity: {
      type: String,
      required: true,
      enum: ['High', 'Medium', 'Low']
    },
    status: {
      type: String,
      required: true,
      enum: ['PASS', 'FAIL']
    },
    evidence: {
      type: String,
      required: true
    },
    remediation: {
      type: String,
      required: true
    },
    codeExample: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

const scanResultSchema = new mongoose.Schema(
  {
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Target',
      required: true,
      index: true
    },
    targetName: {
      type: String,
      required: true
    },
    targetUrl: {
      type: String,
      required: true
    },
    scannedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    complianceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    passedCount: {
      type: Number,
      required: true,
      min: 0
    },
    failedCount: {
      type: Number,
      required: true,
      min: 0
    },
    totalControls: {
      type: Number,
      required: true,
      min: 0
    },
    results: {
      type: [controlResultSchema],
      required: true,
      default: []
    }
  },
  {
    timestamps: true
  }
);

scanResultSchema.index({ targetId: 1, scannedAt: -1 });

const ScanResult = mongoose.model('ScanResult', scanResultSchema);

module.exports = ScanResult;
