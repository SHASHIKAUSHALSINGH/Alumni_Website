const Alumni = require('../models/Alumni');
const { uploadToCloudinary } = require('../config/cloudinary');
const { alumniSubmitSchema } = require('../middleware/validate');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES, ALUMNI_STATUS } = require('../constants');

/**
 * Get approved alumni list with pagination and filtering
 */
const getAlumni = async (req, res) => {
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

    const query = { status: ALUMNI_STATUS.APPROVED };
    
    if (batch && batch !== 'All Batches') {
      query.batch = batch;
    }
    if (department && department !== 'All Departments') {
      query.department = department;
    }
    if (location && location !== 'All Locations') {
      query.location = { $regex: location, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const [alumni, total] = await Promise.all([
      Alumni.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-email -phone'),
      Alumni.countDocuments(query)
    ]);

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Search approved alumni
 */
const searchAlumni = async (req, res) => {
  try {
    const { q, page = 1, limit = 12 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return sendError(res, 'Search query must be at least 2 characters', HTTP_STATUS.BAD_REQUEST);
    }

    const searchRegex = new RegExp(q.trim(), 'i');
    
    const query = {
      status: ALUMNI_STATUS.APPROVED,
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

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error searching alumni:', error);
    return sendError(res, ERROR_MESSAGES.SEARCH_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get public alumni statistics
 */
const getPublicStats = async (req, res) => {
  try {
    const [
      totalAlumni,
      batchStats,
      departmentStats
    ] = await Promise.all([
      Alumni.countDocuments({ status: ALUMNI_STATUS.APPROVED }),
      Alumni.aggregate([
        { $match: { status: ALUMNI_STATUS.APPROVED } },
        { $group: { _id: '$batch', count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
        { $limit: 10 }
      ]),
      Alumni.aggregate([
        { $match: { status: ALUMNI_STATUS.APPROVED } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    return sendSuccess(res, {
      totalAlumni,
      batchStats: batchStats.map(b => ({ batch: b._id, count: b.count })),
      departmentStats: departmentStats.map(d => ({ department: d._id, count: d.count }))
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return sendError(res, 'Failed to fetch statistics', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get single approved alumni profile by ID
 */
const getAlumniById = async (req, res) => {
  try {
    const alumni = await Alumni.findOne({
      _id: req.params.id,
      status: ALUMNI_STATUS.APPROVED
    });

    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    return sendSuccess(res, alumni);
  } catch (error) {
    console.error('Error fetching alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Submit new alumni registration
 */
const submitAlumni = async (req, res) => {
  try {
    const formData = req.body;
    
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
      
      return sendError(res, ERROR_MESSAGES.VALIDATION_FAILED, HTTP_STATUS.BAD_REQUEST, errors);
    }

    const existingAlumni = await Alumni.findOne({ email: value.email.toLowerCase() });
    if (existingAlumni) {
      return sendError(res, ERROR_MESSAGES.EMAIL_EXISTS, HTTP_STATUS.BAD_REQUEST);
    }

    let photoUrl = '';
    let photoPublicId = '';
    if (req.file) {
      try {
        const photoData = await uploadToCloudinary(req.file.buffer, 'alumni');
        if (photoData) {
          photoUrl = typeof photoData === 'string' ? photoData : photoData.secure_url || '';
          photoPublicId = photoData.public_id || '';
          console.log('✅ Photo successfully uploaded to Cloudinary:', photoUrl);
        }
      } catch (uploadError) {
        console.error('❌ Photo upload to Cloudinary failed:', uploadError.message || uploadError);
      }
    }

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
      status: ALUMNI_STATUS.PENDING,
      submittedAt: new Date()
    });

    await alumni.save();

    return sendSuccess(
      res,
      {
        id: alumni._id,
        name: alumni.name,
        status: alumni.status
      },
      HTTP_STATUS.CREATED,
      'Your registration has been submitted successfully. It will be reviewed by an admin.'
    );
  } catch (error) {
    console.error('Error submitting alumni:', error);
    return sendError(res, ERROR_MESSAGES.SUBMIT_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  getAlumni,
  searchAlumni,
  getPublicStats,
  getAlumniById,
  submitAlumni
};
