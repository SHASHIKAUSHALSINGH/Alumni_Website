const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requireRoles, ADMIN_ROLES } = require('../middleware/rbac');
const { uploadExcel } = require('../middleware/upload');
const { loginLimiter } = require('../middleware/rateLimiter');
const adminController = require('../controllers/adminController');
const adminInstitutionController = require('../controllers/adminInstitutionController');
const importExportController = require('../controllers/importExportController');
const analyticsController = require('../controllers/analyticsController');
const contactController = require('../controllers/contactController');
const settingsController = require('../controllers/settingsController');
const contentController = require('../controllers/contentController');

const ALUMNI_MANAGERS = [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.INSTITUTION_ADMIN];
const CONTENT_MANAGERS = [
  ADMIN_ROLES.SUPER_ADMIN,
  ADMIN_ROLES.INSTITUTION_ADMIN,
  ADMIN_ROLES.CONTENT_EDITOR
];
const SUPER_ONLY = [ADMIN_ROLES.SUPER_ADMIN];

// Auth
router.post('/login', loginLimiter, adminController.login);
router.get('/verify', authMiddleware, adminController.verifyToken);

// Dashboard & Analytics (Phase 7.1 & Phase 9)
router.get('/stats', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.getAdminStats);
router.get('/dashboard-stats', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.getDashboardStats);
router.get('/analytics', authMiddleware, requireRoles(...ALUMNI_MANAGERS), analyticsController.getAnalytics);

// Staged Bulk Import & Export (Phase 8)
router.post('/bulk-upload', authMiddleware, requireRoles(...ALUMNI_MANAGERS), uploadExcel.single('file'), adminController.bulkUploadAlumni);
router.post('/import/preview', authMiddleware, requireRoles(...ALUMNI_MANAGERS), uploadExcel.single('file'), importExportController.previewImport);
router.post('/import/commit', authMiddleware, requireRoles(...ALUMNI_MANAGERS), uploadExcel.single('file'), importExportController.commitImport);
router.get('/import/history', authMiddleware, requireRoles(...ALUMNI_MANAGERS), importExportController.getImportHistory);
router.get('/export', authMiddleware, requireRoles(...ALUMNI_MANAGERS), importExportController.exportAlumni);

// Alumni Management & Review Workflow (Phase 6 & Phase 7.2-7.3, 7.7)
router.get('/pending', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.getPendingAlumni);
router.get('/all', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.getAllAlumni);
router.get('/alumni', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.listAlumniAdmin);
router.post('/alumni', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.createAlumniAdmin);
router.post('/alumni/bulk-action', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.bulkAdminAction);
router.put('/alumni/:id/review', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.reviewAlumni);
router.put('/alumni/:id/visibility', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.updateVisibility);
router.put('/alumni/:id/feature', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.updateFeatured);
router.get('/alumni/:id/history', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.getAlumniHistory);
router.get('/alumni/:id/duplicates', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.getAlumniDuplicates);
router.put('/alumni/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.updateAlumni);
router.put('/approve/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.approveAlumni);
router.put('/reject/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.rejectAlumni);

// Institutions & Departments Management (Phase 7.6)
router.get('/institutions', authMiddleware, requireRoles(...CONTENT_MANAGERS), adminInstitutionController.listAdminInstitutions);
router.post('/institutions', authMiddleware, requireRoles(...SUPER_ONLY), adminInstitutionController.createInstitution);
router.put('/institutions/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminInstitutionController.updateInstitution);
router.get('/departments', authMiddleware, requireRoles(...CONTENT_MANAGERS), adminInstitutionController.listAdminDepartments);
router.post('/departments', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminInstitutionController.createDepartment);
router.put('/departments/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminInstitutionController.updateDepartment);

// Admin Users & Audit Logs (Phase 16 & Phase 19)
router.get('/users', authMiddleware, requireRoles(...SUPER_ONLY), adminInstitutionController.listAdminUsers);
router.post('/users', authMiddleware, requireRoles(...SUPER_ONLY), adminInstitutionController.createAdminUser);
router.put('/users/:id', authMiddleware, requireRoles(...SUPER_ONLY), adminInstitutionController.updateAdminUser);
router.get('/activity-logs', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminInstitutionController.listActivityLogs);

// Notifications (Phase 17)
router.get('/notifications', authMiddleware, requireRoles(...CONTENT_MANAGERS), adminInstitutionController.listAdminNotifications);
router.put('/notifications/read-all', authMiddleware, requireRoles(...CONTENT_MANAGERS), adminInstitutionController.markAllNotificationsRead);
router.put('/notifications/:id/read', authMiddleware, requireRoles(...CONTENT_MANAGERS), adminInstitutionController.markNotificationRead);

// Enquiries & Website Settings (Phase 1.6, 1.10, 14)
router.get('/enquiries', authMiddleware, requireRoles(...ALUMNI_MANAGERS), contactController.listContactEnquiries);
router.put('/enquiries/:id/status', authMiddleware, requireRoles(...ALUMNI_MANAGERS), contactController.updateContactEnquiryStatus);
router.get('/settings', authMiddleware, requireRoles(...CONTENT_MANAGERS), settingsController.getAdminSettings);
router.put('/settings', authMiddleware, requireRoles(...SUPER_ONLY), settingsController.updateAdminSettings);

// Success Stories, Opportunities, Events, Announcements, Gallery, Mentorship (Phases 10-13)
router.get('/success-stories', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.listAdminStories);
router.post('/success-stories', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.createAdminStory);
router.put('/success-stories/:id', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.moderateStory);

router.get('/opportunities', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.listAdminOpportunities);
router.post('/opportunities', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.createAdminOpportunity);
router.put('/opportunities/:id', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.moderateOpportunity);

router.get('/events', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.listAdminEvents);
router.post('/events', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.createAdminEvent);
router.put('/events/:id', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.updateAdminEvent);
router.put('/events/:id/cancel', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.cancelAdminEvent);
router.get('/events/:id/participants', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.getEventParticipants);
router.put('/events/:id/participants/:regId', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.markEventAttendance);

router.get('/announcements', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.listAdminAnnouncements);
router.post('/announcements', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.createAdminAnnouncement);
router.put('/announcements/:id', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.updateAdminAnnouncement);

router.get('/gallery', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.listAdminGallery);
router.post('/gallery', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.createAdminGalleryItem);
router.delete('/gallery/:id', authMiddleware, requireRoles(...CONTENT_MANAGERS), contentController.deleteAdminGalleryItem);

router.get('/mentorship/requests', authMiddleware, requireRoles(...ALUMNI_MANAGERS), contentController.listAdminMentorshipRequests);
router.put('/mentorship/requests/:id/status', authMiddleware, requireRoles(...ALUMNI_MANAGERS), contentController.updateAdminMentorshipStatus);

// Legacy parameterized routes MUST stay at the very bottom!
router.put('/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.updateAlumni);
router.delete('/:id', authMiddleware, requireRoles(...ALUMNI_MANAGERS), adminController.deleteAlumni);

module.exports = router;
