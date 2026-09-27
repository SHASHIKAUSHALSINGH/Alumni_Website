const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { submitLimiter, searchLimiter } = require('../middleware/rateLimiter');
const alumniController = require('../controllers/alumniController');

// GET /api/alumni - List approved alumni with pagination and filters
router.get('/', searchLimiter, alumniController.getAlumni);

// GET /api/alumni/search - Search alumni
router.get('/search', searchLimiter, alumniController.searchAlumni);

// GET /api/alumni/stats - Public statistics
router.get('/stats', alumniController.getPublicStats);

// GET /api/alumni/:id - Get single alumni profile
router.get('/:id', alumniController.getAlumniById);

// POST /api/alumni/submit - Submit new alumni registration
router.post('/submit', submitLimiter, upload.single('photo'), alumniController.submitAlumni);

module.exports = router;
