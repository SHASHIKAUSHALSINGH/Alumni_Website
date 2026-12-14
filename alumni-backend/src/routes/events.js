const express = require('express');
const router = express.Router();
const { submitLimiter } = require('../middleware/rateLimiter');
const contentController = require('../controllers/contentController');

router.get('/', contentController.listPublicEvents);
router.get('/:slug', contentController.getPublicEventBySlug);
router.post('/:slug/register', submitLimiter, contentController.registerForEvent);
router.post('/:slug/cancel', submitLimiter, contentController.cancelEventRegistration);

module.exports = router;
