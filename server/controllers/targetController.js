const mongoose = require('mongoose');
const Target = require('../models/Target');
const ScanResult = require('../models/ScanResult');
const { validateTargetUrl } = require('../utils/validateTargetUrl');

const VALID_ENVIRONMENTS = ['Production', 'Staging', 'Local Test'];

/**
 * GET /api/targets
 * Returns all monitored targets sorted newest first.
 */
const getTargets = async (req, res, next) => {
  try {
    const targets = await Target.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: targets,
      message: 'Targets retrieved successfully'
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/targets
 * Validates input and creates a new monitored target.
 */
const createTarget = async (req, res, next) => {
  try {
    const { name, url, environment } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Target name is required and must be at least 2 characters'
      });
    }

    if (!environment || !VALID_ENVIRONMENTS.includes(environment)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Environment must be one of: ${VALID_ENVIRONMENTS.join(', ')}`
      });
    }

    // Reject localhost, private-network, and link-local destinations for user-created targets
    const urlCheck = validateTargetUrl(url, {
      allowDesignatedDemo: false,
      environment
    });

    if (!urlCheck.valid) {
      return res.status(400).json({
        success: false,
        data: null,
        message: urlCheck.error
      });
    }

    const target = await Target.create({
      name: name.trim(),
      url: urlCheck.normalizedUrl,
      environment,
      latestScore: null,
      lastScannedAt: null,
      status: 'Pending'
    });

    return res.status(201).json({
      success: true,
      data: target,
      message: 'Target registered successfully'
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/targets/:id
 * Deletes a target and all associated scan history.
 */
const deleteTarget = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid target ID format'
      });
    }

    const target = await Target.findById(id);
    if (!target) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Target not found'
      });
    }

    const deletedScans = await ScanResult.deleteMany({ targetId: id });
    await Target.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      data: {
        target,
        deletedScansCount: deletedScans.deletedCount
      },
      message: 'Target and associated scan history deleted successfully'
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getTargets,
  createTarget,
  deleteTarget
};
