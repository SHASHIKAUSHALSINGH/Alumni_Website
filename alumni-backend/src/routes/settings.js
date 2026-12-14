const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

// GET /api/settings/public - Public website settings (validated social links)
router.get('/public', settingsController.getPublicSettings);

module.exports = router;
