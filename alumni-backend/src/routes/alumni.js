const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { submitLimiter, searchLimiter, contactLimiter } = require('../middleware/rateLimiter');
const alumniController = require('../controllers/alumniController');

// Static routes MUST be registered before /:id
router.get('/', searchLimiter, alumniController.getAlumni);
router.get('/search', searchLimiter, alumniController.searchAlumni);
router.get('/featured', alumniController.getFeaturedAlumni);
router.get('/stats', alumniController.getPublicStats);
router.post('/submit', submitLimiter, upload.single('photo'), alumniController.submitAlumni);
router.post('/resubmit-correction', submitLimiter, alumniController.resubmitCorrection);

// Parameterized routes
router.get('/:id', alumniController.getAlumniById);
router.post('/:id/contact-request', contactLimiter, alumniController.submitContactRequest);

module.exports = router;
