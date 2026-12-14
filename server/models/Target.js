const mongoose = require('mongoose');

const targetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Target name is required'],
      trim: true,
      minlength: [2, 'Target name must be at least 2 characters'],
      maxlength: [100, 'Target name cannot exceed 100 characters']
    },
    url: {
      type: String,
      required: [true, 'Target URL is required'],
      trim: true
    },
    environment: {
      type: String,
      required: [true, 'Environment is required'],
      enum: ['Production', 'Staging', 'Local Test']
    },
    latestScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },
    lastScannedAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['Pending', 'Compliant', 'At Risk', 'Non-Compliant'],
      default: 'Pending'
    }
  },
  {
    timestamps: true
  }
);

const Target = mongoose.model('Target', targetSchema);

module.exports = Target;
