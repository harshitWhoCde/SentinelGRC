const mongoose = require('mongoose');
const Target = require('../models/Target');
const Control = require('../models/Control');
const ScanResult = require('../models/ScanResult');
const { runComplianceScan } = require('../services/scannerEngine');

// Prevent concurrent duplicate scans for the same target
const activeScans = new Set();

/**
 * POST /api/scans/run/:targetId
 * Runs all compliance controls against a registered target and persists results.
 */
const runScan = async (req, res, next) => {
  const { targetId } = req.params;

  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Invalid target ID format'
    });
  }

  if (activeScans.has(targetId)) {
    return res.status(409).json({
      success: false,
      data: null,
      message: 'An audit scan is already in progress for this target'
    });
  }

  activeScans.add(targetId);

  try {
    const target = await Target.findById(targetId);
    if (!target) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Target not found'
      });
    }

    const controls = await Control.find().sort({ framework: 1, controlId: 1 });
    if (!controls || controls.length === 0) {
      return res.status(500).json({
        success: false,
        data: null,
        message: 'No compliance controls are seeded in the database'
      });
    }

    const scanOutput = await runComplianceScan(target, controls);

    const scanResult = await ScanResult.create({
      targetId: target._id,
      targetName: target.name,
      targetUrl: target.url,
      scannedAt: scanOutput.scannedAt,
      complianceScore: scanOutput.complianceScore,
      passedCount: scanOutput.passedCount,
      failedCount: scanOutput.failedCount,
      totalControls: scanOutput.totalControls,
      results: scanOutput.results
    });

    target.latestScore = scanOutput.complianceScore;
    target.lastScannedAt = scanOutput.scannedAt;
    target.status = scanOutput.postureStatus;
    await target.save();

    return res.status(200).json({
      success: true,
      data: {
        scan: scanResult,
        target
      },
      message: 'Audit completed successfully'
    });
  } catch (err) {
    return next(err);
  } finally {
    activeScans.delete(targetId);
  }
};

/**
 * GET /api/scans/target/:targetId
 * Returns chronological scan history (newest first) for a target.
 */
const getScanHistory = async (req, res, next) => {
  try {
    const { targetId } = req.params;

    if (!mongoose.isValidObjectId(targetId)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid target ID format'
      });
    }

    const target = await Target.findById(targetId);
    if (!target) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Target not found'
      });
    }

    const history = await ScanResult.find({ targetId }).sort({ scannedAt: -1 });

    return res.status(200).json({
      success: true,
      data: history,
      message: 'Scan history retrieved successfully'
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  runScan,
  getScanHistory
};
