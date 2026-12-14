const express = require('express');
const {
  getTargets,
  createTarget,
  deleteTarget
} = require('../controllers/targetController');

const router = express.Router();

router.get('/', getTargets);
router.post('/', createTarget);
router.delete('/:id', deleteTarget);

module.exports = router;
