const express = require('express');
const router = express.Router();
const { generateInterview, getInterview, startInterview, submitAnswer, submitInterview, getInterviewResult } = require('../controllers/interviewController');
const { aiLimiter } = require('../middleware/rateLimiter');

router.post('/generate', aiLimiter, generateInterview);
router.get('/:id', getInterview);
router.post('/:id/start', startInterview);
router.post('/:id/answer', submitAnswer);
router.post('/:id/submit', aiLimiter, submitInterview);
router.get('/:id/result', getInterviewResult);

module.exports = router;
