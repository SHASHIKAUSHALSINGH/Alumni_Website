#!/usr/bin/env node
/**
 * Targeted, Idempotent Institutional & Department Data Correction Migration
 *
 * Usage:
 *   node src/scripts/migrate-institutional-data.js [--dry-run] [--apply] [--report path/to/report.json]
 *
 * Default mode is --dry-run (performs zero database writes).
 *
 * Guarantees:
 * - Preserves all existing MongoDB `_id`s and `slug`s for institutions and departments.
 * - Never deletes, merges, or reseeds collections.
 * - Never writes to the `alumnis` collection (alumni attribution audit is strictly read-only).
 * - Updates only verified factual fields that differ from `DEFAULT_INSTITUTIONS`.
 * - Idempotent: running `--apply` a second time reports 0 changes.
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const { DEFAULT_INSTITUTIONS } = require('../seeds/institutions');

const stripSubdocIds = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripSubdocIds);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      if (key === '_id' || key === '__v') continue;
      const v = value[key];
      if (v === undefined || v === null || v === '') continue;
      out[key] = stripSubdocIds(v);
    }
    return out;
  }
  return value;
};

const normalizeForCompare = (value) => {
  if (value === undefined) return null;
  return stripSubdocIds(value);
};

const areEqual = (a, b) =>
  JSON.stringify(normalizeForCompare(a)) === JSON.stringify(normalizeForCompare(b));

const INSTITUTION_SYNC_FIELDS = [
  'name',
  'shortName',
  'legacyKey',
  'institutionCode',
  'institutionType',
  'heroTagline',
  'establishedYear',
  'description',
  'affiliation',
  'approvalDetails',
  'address',
  'locationLabel',
  'addressNote',
  'district',
  'state',
  'postalCode',
  'contactEmail',
  'contactPhone',
  'officeHours',
  'website',
  'googleMapsUrl',
  'reportedFacultyStaffCount',
  'coreDepartmentCount',
  'publishedSeatIntake',
  'principalDetails',
  'facilities',
  'milestones',
  'campusImages',
  'faculty',
  'verification',
  'isActive'
];

const DEPARTMENT_SYNC_FIELDS = [
  'name',
  'shortName',
  'departmentCode',
  'regularProgramCode',
  'lateralProgramCode',
  'programCodeSourceLabel',
  'description',
  'courseType',
  'courseDuration',
  'establishedYear',
  'introducedYear',
  'intake',
  'regularIntake',
  'lateralIntake',
  'totalIntake',
  'admissionStatus',
  'admissionStatusNote',
  'hodConfirmationStatus',
  'headOfDepartment',
  'faculty',
  'laboratories',
  'historicalAliases',
  'verification',
  'isActive',
  'isAvailableForRegistration'
];

const computeDiffs = (existingDoc, targetObj, fields) => {
  const diffs = [];
  const setFields = {};
  for (const field of fields) {
    const oldValue = existingDoc[field] === undefined ? null : existingDoc[field];
    const newValue = targetObj[field] === undefined ? null : targetObj[field];
    if (!areEqual(oldValue, newValue)) {
      diffs.push({ field, oldValue, newValue });
      setFields[field] = targetObj[field];
    }
  }
  return { diffs, setFields };
};

const runAlumniAttributionAudit = async (institutions) => {
  const rawAlumni = mongoose.connection.collection('alumnis');
  const [total, approvedPublished, assignedByInst, unassignedByDept, bhilihiliMentions] =
    await Promise.all([
      rawAlumni.countDocuments({}),
      rawAlumni.countDocuments({
        status: 'approved',
        approvalStatus: { $nin: ['PENDING', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'REJECTED'] },
        visibilityStatus: { $nin: ['HIDDEN', 'ARCHIVED'] }
      }),
      rawAlumni
        .aggregate([
          { $match: { institutionId: { $ne: null } } },
          {
            $group: {
              _id: '$institutionId',
              total: { $sum: 1 },
              approved: {
                $sum: {
                  $cond: [{ $eq: ['$status', 'approved'] }, 1, 0]
                }
              }
            }
          }
        ])
        .toArray(),
      rawAlumni
        .aggregate([
          { $match: { $or: [{ institutionId: null }, { institutionId: { $exists: false } }] } },
          { $group: { _id: '$department', count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ])
        .toArray(),
      rawAlumni.countDocuments({
        $or: [
          { institutionName: /bhilihili|tarwa|4448|4911/i },
          { bio: /bhilihili|tarwa/i },
          { biography: /bhilihili|tarwa/i },
          { enrollmentNumber: /4448|4911/i }
        ]
      })
    ]);

  const instSlugById = new Map(institutions.map((i) => [String(i._id), i.slug]));

  return {
    totalAlumniRecords: total,
    approvedAndPublishedCount: approvedPublished,
    assignedByInstitution: assignedByInst.map((row) => ({
      institutionId: String(row._id),
      slug: instSlugById.get(String(row._id)) || 'unknown',
      total: row.total,
      approved: row.approved
    })),
    unassignedByDepartment: unassignedByDept.map((row) => ({
      department: row._id || '(empty)',
      count: row.count
    })),
    bhilihiliTextMentions: bhilihiliMentions,
    note: 'Read-only audit. Zero alumni documents were modified.'
  };
};

const runInstitutionalDataMigration = async ({ apply = false } = {}) => {
  const institutionChanges = [];
  const departmentChanges = [];
  const missingRecords = [];
  const instDocsForAudit = [];

  let institutionsModified = 0;
  let departmentsModified = 0;

  for (const instDef of DEFAULT_INSTITUTIONS) {
    const { departments, ...instFields } = instDef;
    const existingInst = await Institution.findOne({ slug: instFields.slug }).lean();

    if (!existingInst) {
      missingRecords.push({
        entityType: 'Institution',
        slug: instFields.slug,
        note: 'Institution record not found; skipped (this script never creates or deletes records).'
      });
      continue;
    }

    instDocsForAudit.push(existingInst);

    const { diffs: instDiffs, setFields: instSetFields } = computeDiffs(
      existingInst,
      instFields,
      INSTITUTION_SYNC_FIELDS
    );

    if (instDiffs.length > 0) {
      institutionChanges.push({
        _id: String(existingInst._id),
        slug: existingInst.slug,
        changesCount: instDiffs.length,
        changes: instDiffs
      });

      if (apply) {
        await Institution.updateOne(
          { _id: existingInst._id },
          { $set: instSetFields },
          { runValidators: true }
        );
        institutionsModified += 1;
      }
    }

    for (const deptDef of departments) {
      const existingDept = await Department.findOne({
        institutionId: existingInst._id,
        slug: deptDef.slug
      }).lean();

      if (!existingDept) {
        missingRecords.push({
          entityType: 'Department',
          institutionSlug: existingInst.slug,
          slug: deptDef.slug,
          note: 'Department record not found; skipped.'
        });
        continue;
      }

      const { diffs: deptDiffs, setFields: deptSetFields } = computeDiffs(
        existingDept,
        deptDef,
        DEPARTMENT_SYNC_FIELDS
      );

      if (deptDiffs.length > 0) {
        departmentChanges.push({
          _id: String(existingDept._id),
          institutionId: String(existingInst._id),
          institutionSlug: existingInst.slug,
          slug: existingDept.slug,
          changesCount: deptDiffs.length,
          changes: deptDiffs
        });

        if (apply) {
          await Department.updateOne(
            { _id: existingDept._id },
            { $set: deptSetFields },
            { runValidators: true }
          );
          departmentsModified += 1;
        }
      }
    }
  }

  const alumniAttributionAudit = await runAlumniAttributionAudit(instDocsForAudit);

  return {
    mode: apply ? 'apply' : 'dry-run',
    timestamp: new Date().toISOString(),
    summary: {
      institutionsPlanned: institutionChanges.length,
      institutionsModified,
      departmentsPlanned: departmentChanges.length,
      departmentsModified,
      missingRecordsCount: missingRecords.length,
      zeroWritesPerformed: !apply || (institutionsModified === 0 && departmentsModified === 0)
    },
    institutionChanges,
    departmentChanges,
    missingRecords,
    alumniAttributionAudit,
    rollbackGuidance:
      'Restore previous field values from the saved JSON dry-run report via targeted $set updates on matching _id documents. All _id and slug identifiers are preserved.'
  };
};

if (require.main === module) {
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
  const args = process.argv.slice(2);
  const apply = args.includes('--apply') && !args.includes('--dry-run');
  const reportIdx = args.indexOf('--report');
  const reportPath = reportIdx !== -1 ? args[reportIdx + 1] : null;

  (async () => {
    try {
      if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is required to run institutional migration CLI');
      }
      await mongoose.connect(process.env.MONGODB_URI);
      const report = await runInstitutionalDataMigration({ apply });

      console.log(JSON.stringify(report, null, 2));
      if (reportPath) {
        fs.writeFileSync(path.resolve(reportPath), JSON.stringify(report, null, 2), 'utf8');
        console.log(`Full migration report written to ${path.resolve(reportPath)}`);
      }
      await mongoose.connection.close();
      process.exit(0);
    } catch (err) {
      console.error('Institutional migration failed:', err.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  runInstitutionalDataMigration
};
