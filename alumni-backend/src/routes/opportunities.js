const express = require('express');
const router = express.Router();
const { submitLimiter } = require('../middleware/rateLimiter');
const contentController = require('../controllers/contentController');

router.get('/', contentController.listPublicOpportunities);
router.post('/submit', submitLimiter, contentController.submitPublicOpportunity);
router.get('/:slug', contentController.getPublicOpportunityBySlug);
router.post('/:slug/report', submitLimiter, contentController.reportOpportunity);

module.exports = router;
