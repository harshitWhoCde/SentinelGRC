const express = require('express');
const { runScan, getScanHistory } = require('../controllers/scanController');

const router = express.Router();

router.post('/run/:targetId', runScan);
router.get('/target/:targetId', getScanHistory);

module.exports = router;
