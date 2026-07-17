const express = require('express');
const router = express.Router();
const { createAnalysis, getAnalyses, getAnalysis } = require('../controllers/analysisController');
const { aiLimiter } = require('../middleware/rateLimiter');

router.post('/', aiLimiter, createAnalysis);
router.get('/', getAnalyses);
router.get('/:id', getAnalysis);

module.exports = router;
