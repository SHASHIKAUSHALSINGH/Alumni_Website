const express = require('express');
const router = express.Router();
const { contactLimiter } = require('../middleware/rateLimiter');
const contactController = require('../controllers/contactController');

// POST /api/contact - Submit public contact enquiry
router.post('/', contactLimiter, contactController.submitContactEnquiry);

module.exports = router;
