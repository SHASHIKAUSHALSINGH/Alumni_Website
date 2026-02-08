const express = require('express');
const router = express.Router();
const Alumni = require('../models/Alumni');
const { uploadToCloudinary } = require('../config/cloudinary');
const upload = require('../middleware/upload');
const { alumniSubmitSchema, validate } = require('../middleware/validate');
const { submitLimiter, searchLimiter } = require('../middleware/rateLimiter');

// GET /api/alumni - List approved alumni with pagination and filters
router.get('/', searchLimiter, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      batch,
      department,
      location,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = { status: 'approved' };
    
    if (batch && batch !== 'All Batches') {
      query.batch = batch;
    }
    if (department && department !== 'All Departments') {
      query.department = department;
    }
    if (location && location !== 'All Locations') {
      query.location = { $regex: location, $options: 'i' };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build sort object
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute query
    const [alumni, total] = await Promise.all([
      Alumni.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-email -phone'), // Don't expose personal info in list
      Alumni.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: alumni,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alumni'
    });
  }
});

// GET /api/alumni/search - Search alumni
router.get('/search', searchLimiter, async (req, res) => {
  try {
    const { q, page = 1, limit = 12 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search query must be at least 2 characters'
      });
    }

    const searchRegex = new RegExp(q.trim(), 'i');
    
    const query = {
      status: 'approved',
      $or: [
        { name: searchRegex },
        { company: searchRegex },
        { role: searchRegex },
        { location: searchRegex },
        { department: searchRegex }
      ]
    };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [alumni, total] = await Promise.all([
      Alumni.find(query)
        .sort({ name: 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select('-email -phone'),
      Alumni.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: alumni,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error searching alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed'
    });
  }
});

// GET /api/alumni/stats - Public statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      totalAlumni,
      batchStats,
      departmentStats
    ] = await Promise.all([
      Alumni.countDocuments({ status: 'approved' }),
      Alumni.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: '$batch', count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
        { $limit: 10 }
      ]),
      Alumni.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        totalAlumni,
        batchStats: batchStats.map(b => ({ batch: b._id, count: b.count })),
        departmentStats: departmentStats.map(d => ({ department: d._id, count: d.count }))
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

// GET /api/alumni/:id - Get single alumni profile
router.get('/:id', async (req, res) => {
  try {
    const alumni = await Alumni.findOne({
      _id: req.params.id,
      status: 'approved'
    });

    if (!alumni) {
      return res.status(404).json({
        success: false,
        error: 'Alumni not found'
      });
    }

    res.json({
      success: true,
      data: alumni
    });
  } catch (error) {
    console.error('Error fetching alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alumni'
    });
  }
});

// POST /api/alumni/submit - Submit new alumni registration
router.post('/submit', submitLimiter, upload.single('photo'), async (req, res) => {
  try {
    // Parse form data
    const formData = req.body;
    
    // Validate request body
    const { error, value } = alumniSubmitSchema.validate({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      batch: formData.batch,
      department: formData.department,
      currentRole: formData.currentRole,
      currentCompany: formData.currentCompany,
      location: formData.location,
      linkedin: formData.linkedin,
      bio: formData.bio
    }, { abortEarly: false });

    if (error) {
      const errors = error.details.map(err => ({
        field: err.path.join('.'),
        message: err.message
      }));
      
      console.error('❌ Validation failed:', errors);
      
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors
      });
    }

    // Check if email already exists
    const existingAlumni = await Alumni.findOne({ email: value.email.toLowerCase() });
    if (existingAlumni) {
      return res.status(400).json({
        success: false,
        error: 'An alumni with this email already exists'
      });
    }

    // Upload photo to Cloudinary if provided
    let photoUrl = '';
    if (req.file) {
      try {
        photoUrl = await uploadToCloudinary(req.file.buffer);
      } catch (uploadError) {
        console.error('Photo upload failed:', uploadError);
        // Continue without photo if upload fails
      }
    }

    // Create alumni record
    const alumni = new Alumni({
      name: `${value.firstName} ${value.lastName}`.trim(),
      email: value.email.toLowerCase(),
      phone: value.phone || '',
      batch: value.batch,
      department: value.department,
      role: value.currentRole || '',
      company: value.currentCompany || '',
      location: value.location || '',
      linkedin: value.linkedin || '',
      bio: value.bio || '',
      photo: photoUrl,
      status: 'pending',
      submittedAt: new Date()
    });

    await alumni.save();

    res.status(201).json({
      success: true,
      message: 'Your registration has been submitted successfully. It will be reviewed by an admin.',
      data: {
        id: alumni._id,
        name: alumni.name,
        status: alumni.status
      }
    });
  } catch (error) {
    console.error('Error submitting alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit registration. Please try again.'
    });
  }
});

module.exports = router;
