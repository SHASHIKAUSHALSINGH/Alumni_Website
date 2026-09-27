const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadExcel } = require('../middleware/upload');
const { loginLimiter } = require('../middleware/rateLimiter');
const adminController = require('../controllers/adminController');

// POST /api/admin/login - Admin login
router.post('/login', loginLimiter, adminController.login);

// GET /api/admin/verify - Verify JWT token
router.get('/verify', authMiddleware, adminController.verifyToken);

// GET /api/admin/stats - Dashboard statistics
router.get('/stats', authMiddleware, adminController.getAdminStats);

// GET /api/admin/pending - Get pending submissions
router.get('/pending', authMiddleware, adminController.getPendingAlumni);

// GET /api/admin/all - Get all alumni (admin view)
router.get('/all', authMiddleware, adminController.getAllAlumni);

// PUT /api/admin/approve/:id - Approve alumni
router.put('/approve/:id', authMiddleware, adminController.approveAlumni);

// PUT /api/admin/reject/:id - Reject alumni
router.put('/reject/:id', authMiddleware, adminController.rejectAlumni);

// POST /api/admin/bulk-upload - Bulk upload alumni from Excel/CSV
router.post('/bulk-upload', authMiddleware, uploadExcel.single('file'), adminController.bulkUploadAlumni);

// PUT /api/admin/:id - Edit alumni
router.put('/:id', authMiddleware, adminController.updateAlumni);

// DELETE /api/admin/:id - Delete alumni
router.delete('/:id', authMiddleware, adminController.deleteAlumni);

module.exports = router;
