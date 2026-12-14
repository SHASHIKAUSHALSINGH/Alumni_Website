const mongoose = require('mongoose');
const Alumni = require('../models/Alumni');
const { resolveAdminInstitutionFilter } = require('../middleware/rbac');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

/**
 * GET /api/admin/analytics - Phase 9 accurate MongoDB aggregation analytics
 * Explicitly defines populations, handles missing values, and avoids 10-batch truncation.
 */
const getAnalytics = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const baseMatch = {};
    if (scope.filter.institutionId !== undefined) {
      baseMatch.institutionId =
        typeof scope.filter.institutionId === 'string'
          ? new mongoose.Types.ObjectId(scope.filter.institutionId)
          : scope.filter.institutionId && scope.filter.institutionId.$in
            ? { $in: scope.filter.institutionId.$in.map((id) => new mongoose.Types.ObjectId(id)) }
            : scope.filter.institutionId;
    }

    if (typeof req.query.departmentId === 'string' && /^[0-9a-fA-F]{24}$/.test(req.query.departmentId)) {
      baseMatch.departmentId = new mongoose.Types.ObjectId(req.query.departmentId);
    }

    if (typeof req.query.batch === 'string' && req.query.batch.trim() && req.query.batch !== 'all') {
      baseMatch.batch = req.query.batch.trim();
    }

    if (req.query.fromDate || req.query.toDate) {
      const dateCond = {};
      if (req.query.fromDate && !Number.isNaN(Date.parse(req.query.fromDate))) {
        dateCond.$gte = new Date(req.query.fromDate);
      }
      if (req.query.toDate && !Number.isNaN(Date.parse(req.query.toDate))) {
        const end = new Date(req.query.toDate);
        end.setHours(23, 59, 59, 999);
        dateCond.$lte = end;
      }
      if (Object.keys(dateCond).length > 0) {
        baseMatch.createdAt = dateCond;
      }
    }

    const approvedMatch = { ...baseMatch, status: 'approved' };

    const [
      totalsFacet,
      institutionDistribution,
      departmentDistribution,
      graduationYearDistribution,
      monthlyRegistrations,
      employmentDistribution,
      topEmployers,
      cityDistribution,
      reviewTimeStats
    ] = await Promise.all([
      Alumni.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: null,
            totalApplications: { $sum: 1 },
            approvedCount: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejectedCount: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            mentorshipCount: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$status', 'approved'] }, { $eq: ['$availableForMentorship', true] }] },
                  1,
                  0
                ]
              }
            },
            referralCount: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$status', 'approved'] }, { $eq: ['$availableForReferrals', true] }] },
                  1,
                  0
                ]
              }
            },
            claimedCount: { $sum: { $cond: [{ $eq: ['$accountClaimStatus', 'CLAIMED'] }, 1, 0] } },
            incompleteCount: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $in: [{ $ifNull: ['$phone', ''] }, ['', null]] },
                      { $eq: [{ $ifNull: ['$institutionId', null] }, null] }
                    ]
                  },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]),
      Alumni.aggregate([
        { $match: approvedMatch },
        {
          $lookup: {
            from: 'institutions',
            localField: 'institutionId',
            foreignField: '_id',
            as: 'inst'
          }
        },
        {
          $group: {
            _id: { $ifNull: [{ $arrayElemAt: ['$inst.shortName', 0] }, 'Unassigned'] },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]),
      Alumni.aggregate([
        { $match: approvedMatch },
        {
          $group: {
            _id: { $ifNull: ['$department', 'Unspecified'] },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]),
      // Full batch distribution — NO $limit truncation
      Alumni.aggregate([
        { $match: approvedMatch },
        {
          $group: {
            _id: {
              $cond: [
                { $in: [{ $ifNull: ['$batch', ''] }, ['', null]] },
                'Unspecified',
                '$batch'
              ]
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: -1 } }
      ]),
      Alumni.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: { $ifNull: ['$createdAt', new Date()] } } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Alumni.aggregate([
        { $match: approvedMatch },
        {
          $group: {
            _id: {
              $ifNull: [
                '$employmentSector',
                { $ifNull: ['$employmentType', 'Unspecified'] }
              ]
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]),
      Alumni.aggregate([
        {
          $match: {
            ...approvedMatch,
            company: { $nin: ['', null, 'N/A', 'n/a', '-', 'na', 'NA', 'None'] }
          }
        },
        {
          $group: {
            _id: { $toLower: { $trim: { input: '$company' } } },
            displayName: { $first: { $trim: { input: '$company' } } },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 15 }
      ]),
      Alumni.aggregate([
        {
          $match: {
            ...approvedMatch,
            location: { $nin: ['', null, 'N/A', 'n/a', '-', 'na', 'NA', 'None'] }
          }
        },
        {
          $group: {
            _id: { $toLower: { $trim: { input: '$location' } } },
            displayName: { $first: { $trim: { input: '$location' } } },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 15 }
      ]),
      Alumni.aggregate([
        {
          $match: {
            ...baseMatch,
            status: 'approved',
            approvedAt: { $ne: null },
            submittedAt: { $ne: null }
          }
        },
        {
          $project: {
            diffHours: {
              $divide: [{ $subtract: ['$approvedAt', '$submittedAt'] }, 3600000]
            }
          }
        },
        {
          $group: {
            _id: null,
            avgHours: { $avg: '$diffHours' }
          }
        }
      ])
    ]);

    const t = totalsFacet[0] || {
      totalApplications: 0,
      approvedCount: 0,
      rejectedCount: 0,
      pendingCount: 0,
      mentorshipCount: 0,
      referralCount: 0,
      claimedCount: 0,
      incompleteCount: 0
    };

    const decidedCount = t.approvedCount + t.rejectedCount;
    const approvalRate = decidedCount > 0 ? Number(((t.approvedCount / decidedCount) * 100).toFixed(1)) : 0;
    const averageReviewTimeHours =
      reviewTimeStats[0]?.avgHours !== undefined && reviewTimeStats[0]?.avgHours !== null
        ? Number(Math.max(0, reviewTimeStats[0].avgHours).toFixed(2))
        : 0;

    return sendSuccess(res, {
      populations: {
        allApplications: 'All matching records across PENDING, APPROVED, and REJECTED',
        approvedDirectory: 'All matching APPROVED records',
        decidedApplications: 'APPROVED + REJECTED records'
      },
      summary: {
        totalApplications: t.totalApplications,
        approvedCount: t.approvedCount,
        rejectedCount: t.rejectedCount,
        pendingCount: t.pendingCount,
        mentorshipAvailable: t.mentorshipCount,
        referralAvailable: t.referralCount,
        claimedProfiles: t.claimedCount,
        unclaimedProfiles: Math.max(0, t.totalApplications - t.claimedCount),
        incompleteProfiles: t.incompleteCount,
        approvalRate,
        averageReviewTimeHours
      },
      institutionDistribution: institutionDistribution.map((x) => ({ name: x._id, count: x.count })),
      departmentDistribution: departmentDistribution.map((x) => ({ department: x._id, count: x.count })),
      graduationYearDistribution: graduationYearDistribution.map((x) => ({ batch: x._id, count: x.count })),
      monthlyRegistrations: monthlyRegistrations.map((x) => ({ month: x._id, count: x.count })),
      employmentDistribution: employmentDistribution.map((x) => ({ sector: x._id, count: x.count })),
      topEmployers: topEmployers.map((x) => ({ company: x.displayName, count: x.count })),
      cityDistribution: cityDistribution.map((x) => ({ city: x.displayName, count: x.count }))
    });
  } catch (err) {
    console.error('Error generating analytics:', err);
    return sendError(res, 'Failed to compute analytics', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  getAnalytics
};
