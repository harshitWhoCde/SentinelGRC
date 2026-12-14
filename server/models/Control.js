const mongoose = require('mongoose');

const CHECK_TYPES = [
  'HTTPS_ENFORCEMENT',
  'TLS_CERT_VALIDITY',
  'HSTS_HEADER',
  'CLICKJACKING_PROTECTION',
  'MIME_SNIFFING_PROTECTION',
  'SERVER_BANNER_LEAK',
  'CORS_POLICY_CHECK',
  'SENSITIVE_PATH_EXPOSURE'
];

const controlSchema = new mongoose.Schema(
  {
    controlId: {
      type: String,
      required: [true, 'Control ID is required'],
      unique: true,
      trim: true
    },
    framework: {
      type: String,
      required: [true, 'Framework is required'],
      enum: ['ISO 27001:2022', 'DPDPA']
    },
    title: {
      type: String,
      required: [true, 'Control title is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Control description is required'],
      trim: true
    },
    checkType: {
      type: String,
      required: [true, 'Check type is required'],
      enum: CHECK_TYPES
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: ['High', 'Medium', 'Low']
    },
    remediation: {
      type: String,
      required: [true, 'Remediation guidance is required'],
      trim: true
    },
    codeExample: {
      type: String,
      required: [true, 'Code example is required']
    }
  },
  {
    timestamps: true
  }
);

const Control = mongoose.model('Control', controlSchema);

module.exports = Control;
module.exports.CHECK_TYPES = CHECK_TYPES;
