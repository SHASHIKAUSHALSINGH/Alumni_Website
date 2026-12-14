const express = require('express');
const router = express.Router();
const institutionController = require('../controllers/institutionController');

// GET /api/institutions
router.get('/', institutionController.listInstitutions);

// GET /api/institutions/:slug
router.get('/:slug', institutionController.getInstitutionBySlug);

// GET /api/institutions/:slug/departments
router.get('/:slug/departments', institutionController.getInstitutionDepartments);

// GET /api/institutions/:slug/departments/:deptSlug
router.get('/:slug/departments/:deptSlug', institutionController.getInstitutionDepartmentDetail);

module.exports = router;
