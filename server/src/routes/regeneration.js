const express = require('express');
const router = express.Router();
const { getEligibility, previewRegeneration, confirmRegeneration, getRegenerationHistory } = require('../controllers/regenerationController');
const { aiLimiter } = require('../middleware/rateLimiter');

router.get('/eligibility/:analysisId', getEligibility);
router.post('/preview', aiLimiter, previewRegeneration);
router.post('/generate', confirmRegeneration);
router.get('/history', getRegenerationHistory);

module.exports = router;
