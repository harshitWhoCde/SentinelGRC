const express = require('express');
const Control = require('../models/Control');

const router = express.Router();

/**
 * GET /api/controls
 * Returns all seeded compliance controls.
 */
router.get('/', async (req, res, next) => {
  try {
    const controls = await Control.find().sort({ framework: 1, controlId: 1 });
    return res.status(200).json({
      success: true,
      data: controls,
      message: 'Compliance controls retrieved successfully'
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
