const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Alumni = require('../models/Alumni');
const authMiddleware = require('../middleware/auth');
const { adminLoginSchema, rejectSchema, validate } = require('../middleware/validate');
const { loginLimiter } = require('../middleware/rateLimiter');

// POST /api/admin/login - Admin login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    const { error } = adminLoginSchema.validate({ username, password });
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    // Find admin by username
    const admin = await Admin.findOne({ username }).select('+password');
    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check password
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Update last login without triggering pre-save hook
    await Admin.updateOne({ _id: admin._id }, { lastLogin: new Date() });

    // Generate JWT token
    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        admin: {
          id: admin._id,
          username: admin.username,
          email: admin.email,
          role: admin.role
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed. Please try again.'
    });
  }
});

// GET /api/admin/verify - Verify JWT token
router.get('/verify', authMiddleware, (req, res) => {
  res.json({
    success: true,
    data: {
      valid: true,
      admin: req.admin
    }
  });
});

// GET /api/admin/stats - Dashboard statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const [
      totalApproved,
      totalPending,
      totalRejected,
      recentSubmissions,
      batchStats,
      departmentStats
    ] = await Promise.all([
      Alumni.countDocuments({ status: 'approved' }),
      Alumni.countDocuments({ status: 'pending' }),
      Alumni.countDocuments({ status: 'rejected' }),
      Alumni.find({ status: 'pending' })
        .sort({ submittedAt: -1 })
        .limit(5)
        .select('name email batch department submittedAt'),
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
        totalApproved,
        totalPending,
        totalRejected,
        total: totalApproved + totalPending + totalRejected,
        recentSubmissions,
        batchStats: batchStats.map(b => ({ batch: b._id, count: b.count })),
        departmentStats: departmentStats.map(d => ({ department: d._id, count: d.count }))
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

// GET /api/admin/pending - Get pending submissions
router.get('/pending', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [alumni, total] = await Promise.all([
      Alumni.find({ status: 'pending' })
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Alumni.countDocuments({ status: 'pending' })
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
    console.error('Error fetching pending:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending submissions'
    });
  }
});

// GET /api/admin/all - Get all alumni (admin view)
router.get('/all', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, batch, department } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {};
    if (status && status !== 'all') query.status = status;
    if (batch && batch !== 'All Batches') query.batch = batch;
    if (department && department !== 'All Departments') query.department = department;

    const [alumni, total] = await Promise.all([
      Alumni.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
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
    console.error('Error fetching all alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alumni'
    });
  }
});

// PUT /api/admin/approve/:id - Approve alumni
router.put('/approve/:id', authMiddleware, async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id);
    
    if (!alumni) {
      return res.status(404).json({
        success: false,
        error: 'Alumni not found'
      });
    }

    if (alumni.status === 'approved') {
      return res.status(400).json({
        success: false,
        error: 'Alumni is already approved'
      });
    }

    alumni.status = 'approved';
    alumni.approvedAt = new Date();
    alumni.approvedBy = req.admin.id;
    alumni.rejectionReason = undefined;
    
    await alumni.save();

    res.json({
      success: true,
      message: 'Alumni approved successfully',
      data: alumni
    });
  } catch (error) {
    console.error('Error approving alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to approve alumni'
    });
  }
});

// PUT /api/admin/reject/:id - Reject alumni
router.put('/reject/:id', authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;

    // Validate reason
    const { error } = rejectSchema.validate({ reason });
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    const alumni = await Alumni.findById(req.params.id);
    
    if (!alumni) {
      return res.status(404).json({
        success: false,
        error: 'Alumni not found'
      });
    }

    alumni.status = 'rejected';
    alumni.rejectionReason = reason;
    
    await alumni.save();

    res.json({
      success: true,
      message: 'Alumni rejected',
      data: alumni
    });
  } catch (error) {
    console.error('Error rejecting alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reject alumni'
    });
  }
});

// PUT /api/admin/:id - Edit alumni
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const updates = req.body;
    
    const alumni = await Alumni.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!alumni) {
      return res.status(404).json({
        success: false,
        error: 'Alumni not found'
      });
    }

    res.json({
      success: true,
      message: 'Alumni updated successfully',
      data: alumni
    });
  } catch (error) {
    console.error('Error updating alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update alumni'
    });
  }
});

// DELETE /api/admin/:id - Delete alumni
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const alumni = await Alumni.findByIdAndDelete(req.params.id);

    if (!alumni) {
      return res.status(404).json({
        success: false,
        error: 'Alumni not found'
      });
    }

    res.json({
      success: true,
      message: 'Alumni deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting alumni:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete alumni'
    });
  }
});

module.exports = router;
