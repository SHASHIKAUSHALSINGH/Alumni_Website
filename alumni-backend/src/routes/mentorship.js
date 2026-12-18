const express = require('express');
const router = express.Router();
const { submitLimiter } = require('../middleware/rateLimiter');
const contentController = require('../controllers/contentController');

router.get('/mentors', contentController.listPublicMentors);
router.post('/requests', submitLimiter, contentController.submitMentorshipRequest);

module.exports = router;
