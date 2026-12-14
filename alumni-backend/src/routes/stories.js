const express = require('express');
const router = express.Router();
const { submitLimiter } = require('../middleware/rateLimiter');
const contentController = require('../controllers/contentController');

router.get('/', contentController.listPublicStories);
router.post('/submit', submitLimiter, contentController.submitPublicStory);
router.get('/:slug', contentController.getPublicStoryBySlug);

module.exports = router;
