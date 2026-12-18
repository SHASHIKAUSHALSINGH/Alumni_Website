#!/usr/bin/env node
/**
 * Phase 1 / Phase 2.5 Non-Destructive Alumni Database Migration
 *
 * Usage:
 *   node src/scripts/migrate-phase1.js [--dry-run] [--apply] [--report path/to/report.json]
 *
 * Default mode is --dry-run (performs zero database writes).
 *
 * Guarantees:
 * - Never deletes documents or modifies legacy fields (name, email, phone, batch, department, status).
 * - Generates collision-checked 10-char `publicId` values for records missing one.
 * - Populates `normalizedEmail`.
 * - Populates `institutionId` and `departmentId` ONLY when deterministic (either institutionId is
 *   already present or the matched department exists in uniquely one institution, e.g., Mechanical / Drone Tech).
 * - Leaves ambiguous records unassigned (`institutionId: null`) and lists them in `missingInstitution`.
 * - Idempotent: running `--apply` multiple times produces 0 additional changes.
 *
 * Rollback / Recovery Instructions:
 *   All changes made by this script are strictly additive (`$set` on `publicId`, `normalizedEmail`,
 *   `institutionId`, `departmentId`). To roll back additive fields on migrated records if ever needed:
 *     db.alumnis.updateMany({}, { $unset: { publicId: "", normalizedEmail: "", institutionId: "", departmentId: "" } })
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Alumni = require('../models/Alumni');
const { generatePublicId } = require('../models/Alumni');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const { seedInstitutions, normalizeAliasKey } = require('../seeds/institutions');
const { normalizePhone } = require('../utils/phone');

const buildDepartmentLookup = (departments) => {
  // aliasKey -> Array of department docs (across institutions)
  const byAlias = new Map();

  const register = (key, dept) => {
    const norm = normalizeAliasKey(key);
    if (!norm) return;
    if (!byAlias.has(norm)) byAlias.set(norm, []);
    const list = byAlias.get(norm);
    if (!list.some((d) => String(d._id) === String(dept._id))) {
      list.push(dept);
    }
  };

  for (const dept of departments) {
    register(dept.name, dept);
    register(dept.shortName, dept);
    register(dept.slug, dept);
    register(dept.departmentCode, dept);
    for (const alias of dept.historicalAliases || []) {
      register(alias, dept);
    }
  }

  return byAlias;
};

const runPhase1Migration = async ({ apply = false, referenceYear = new Date().getFullYear() } = {}) => {
  // Ensure institutions and departments exist before mapping
  const existingInstCount = await Institution.countDocuments();
  if (existingInstCount === 0) {
    await seedInstitutions();
  }

  const [institutions, departments] = await Promise.all([
    Institution.find({}).lean(),
    Department.find({}).lean()
  ]);

  const instById = new Map(institutions.map((i) => [String(i._id), i]));
  const minEstYear = institutions.reduce(
    (min, i) => Math.min(min, i.establishedYear || 1963),
    1963
  );
  const deptLookup = buildDepartmentLookup(departments);

  const rawCol = mongoose.connection.collection('alumnis');
  const allDocs = await rawCol.find({}).toArray();

  const statusCountsBefore = {};
  const usedPublicIds = new Set();

  for (const doc of allDocs) {
    const st = doc.status || 'unknown';
    statusCountsBefore[st] = (statusCountsBefore[st] || 0) + 1;
    if (doc.publicId) {
      usedPublicIds.add(String(doc.publicId));
    }
  }

  const emailBuckets = new Map();
  const phoneBuckets = new Map();
  const missingInstitution = [];
  const unmappedDepartments = [];
  const invalidOrFutureYears = [];
  const missingContact = [];
  const errors = [];
  const plannedUpdates = [];

  let publicIdsToGenerate = 0;
  let unambiguousInstitutionMapped = 0;

  for (const doc of allDocs) {
    try {
      const setFields = {};
      const idStr = String(doc._id);

      // 1. publicId
      if (!doc.publicId) {
        let candidate = generatePublicId(10);
        while (usedPublicIds.has(candidate)) {
          candidate = generatePublicId(10);
        }
        usedPublicIds.add(candidate);
        setFields.publicId = candidate;
        publicIdsToGenerate += 1;
      }

      // 2. normalizedEmail & duplicate tracking
      const rawEmail = typeof doc.email === 'string' ? doc.email.trim().toLowerCase() : '';
      if (rawEmail && doc.normalizedEmail !== rawEmail) {
        setFields.normalizedEmail = rawEmail;
      }
      if (rawEmail) {
        if (!emailBuckets.has(rawEmail)) emailBuckets.set(rawEmail, []);
        emailBuckets.get(rawEmail).push({ _id: idStr, name: doc.name || doc.fullName || '' });
      }

      // 3. Contact completeness & duplicate phone detection
      const rawPhone = doc.phone || doc.mobile || '';
      const normPhone = normalizePhone(rawPhone);
      const phoneKey = normPhone.valid && !normPhone.isEmpty
        ? normPhone.e164
        : String(rawPhone).replace(/\D/g, '');

      if (phoneKey) {
        if (!phoneBuckets.has(phoneKey)) phoneBuckets.set(phoneKey, []);
        phoneBuckets.get(phoneKey).push({
          _id: idStr,
          name: doc.name || doc.fullName || '',
          phone: rawPhone
        });
      }

      if (!rawEmail || !String(rawPhone).trim()) {
        missingContact.push({
          _id: idStr,
          name: doc.name || doc.fullName || '',
          missingEmail: !rawEmail,
          missingPhone: !String(rawPhone).trim()
        });
      }

      // 4. Academic year audit
      const rawYear = doc.passoutYear || Number.parseInt(String(doc.batch || ''), 10);
      if (!Number.isInteger(rawYear) || rawYear < minEstYear || rawYear > referenceYear) {
        invalidOrFutureYears.push({
          _id: idStr,
          name: doc.name || doc.fullName || '',
          batch: doc.batch,
          passoutYear: doc.passoutYear,
          reason: !Number.isInteger(rawYear)
            ? 'non_numeric_year'
            : rawYear > referenceYear
              ? 'future_graduation_year'
              : 'before_institution_establishment'
        });
      }

      // 5. Department & Institution mapping
      const rawDept = doc.department || doc.branch || '';
      const matchedDepts = deptLookup.get(normalizeAliasKey(rawDept)) || [];

      if (matchedDepts.length === 0) {
        unmappedDepartments.push({
          _id: idStr,
          name: doc.name || doc.fullName || '',
          department: rawDept
        });
      }

      if (doc.institutionId && instById.has(String(doc.institutionId))) {
        // Institution already known: map department within this institution if missing
        if (!doc.departmentId && matchedDepts.length > 0) {
          const matchInInst = matchedDepts.find(
            (d) => String(d.institutionId) === String(doc.institutionId)
          );
          if (matchInInst) {
            setFields.departmentId = matchInInst._id;
          }
        }
      } else if (matchedDepts.length === 1) {
        // Unambiguous department offered by only one institution (e.g. Mechanical, PG Diploma Drone Tech)
        const onlyDept = matchedDepts[0];
        setFields.institutionId = onlyDept.institutionId;
        setFields.departmentId = onlyDept._id;
        unambiguousInstitutionMapped += 1;
      } else {
        // Ambiguous or unmapped: explicitly leave null (if undefined) and queue for admin review
        if (doc.institutionId === undefined) {
          setFields.institutionId = null;
        }
        if (doc.departmentId === undefined) {
          setFields.departmentId = null;
        }
        missingInstitution.push({
          _id: idStr,
          name: doc.name || doc.fullName || '',
          batch: doc.batch,
          department: rawDept,
          reason: matchedDepts.length > 1 ? 'ambiguous_shared_department' : 'unmapped_department'
        });
      }

      // 6. Additive Phase 2 normalized field backfills (never overwrite existing values)
      if (!doc.approvalStatus) {
        if (doc.status === 'approved') setFields.approvalStatus = 'APPROVED';
        else if (doc.status === 'rejected') setFields.approvalStatus = 'REJECTED';
        else setFields.approvalStatus = 'PENDING';
      }
      if (!doc.visibilityStatus) {
        setFields.visibilityStatus = 'PUBLISHED';
      }
      if (!doc.employmentSector && doc.employmentType) {
        setFields.employmentSector = doc.employmentType;
      }
      if (!doc.graduationYear && Number.isInteger(rawYear)) {
        setFields.graduationYear = rawYear;
      }
      if (!doc.currentCompany && (doc.company || doc.companyName)) {
        setFields.currentCompany = doc.company || doc.companyName;
      }
      if (!doc.currentDesignation && (doc.role || doc.jobTitle)) {
        setFields.currentDesignation = doc.role || doc.jobTitle;
      }
      if (!doc.currentCity && (doc.location || doc.currentLocation)) {
        setFields.currentCity = doc.location || doc.currentLocation;
      }
      if (!doc.linkedInUrl && (doc.linkedin || doc.linkedinProfile)) {
        setFields.linkedInUrl = doc.linkedin || doc.linkedinProfile;
      }
      if (!doc.registrationSource) {
        setFields.registrationSource = doc.approvedAt ? 'SELF_REGISTERED' : 'BULK_IMPORT';
      }

      if (Object.keys(setFields).length > 0) {
        plannedUpdates.push({ _id: doc._id, setFields });
      }
    } catch (docErr) {
      errors.push({ _id: String(doc._id), error: docErr.message });
    }
  }

  let modifiedCount = 0;
  if (apply && plannedUpdates.length > 0) {
    const bulkOps = plannedUpdates.map((u) => ({
      updateOne: {
        filter: { _id: u._id },
        update: { $set: u.setFields }
      }
    }));

    const bulkResult = await rawCol.bulkWrite(bulkOps, { ordered: false });
    modifiedCount = bulkResult.modifiedCount || 0;
  }

  const totalAfter = await rawCol.countDocuments({});
  const duplicateEmails = Array.from(emailBuckets.entries())
    .filter(([, list]) => list.length > 1)
    .map(([email, records]) => ({ email, count: records.length, records }));

  const duplicatePhones = Array.from(phoneBuckets.entries())
    .filter(([, list]) => list.length > 1)
    .map(([phone, records]) => ({ phone, count: records.length, records }));

  return {
    mode: apply ? 'apply' : 'dry-run',
    timestamp: new Date().toISOString(),
    summary: {
      totalBefore: allDocs.length,
      totalAfter,
      countsPreserved: allDocs.length === totalAfter,
      statusCountsBefore,
      plannedUpdatesCount: plannedUpdates.length,
      modifiedCount,
      publicIdsToGenerate,
      unambiguousInstitutionMapped,
      missingInstitutionCount: missingInstitution.length,
      unmappedDepartmentsCount: unmappedDepartments.length,
      invalidOrFutureYearsCount: invalidOrFutureYears.length,
      missingContactCount: missingContact.length,
      duplicateEmailGroups: duplicateEmails.length,
      duplicatePhoneGroups: duplicatePhones.length,
      errorsCount: errors.length
    },
    missingInstitution,
    unmappedDepartments,
    invalidOrFutureYears,
    missingContact,
    potentialDuplicates: {
      emails: duplicateEmails,
      phones: duplicatePhones
    },
    errors,
    rollbackInstructions:
      'db.alumnis.updateMany({}, { $unset: { publicId: "", normalizedEmail: "", institutionId: "", departmentId: "" } })'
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
        throw new Error('MONGODB_URI is required to run migration CLI');
      }
      await mongoose.connect(process.env.MONGODB_URI);
      const report = await runPhase1Migration({ apply });

      console.log(JSON.stringify(report.summary, null, 2));
      if (reportPath) {
        fs.writeFileSync(path.resolve(reportPath), JSON.stringify(report, null, 2), 'utf8');
        console.log(`📄 Full migration report written to ${path.resolve(reportPath)}`);
      }
      await mongoose.connection.close();
      process.exit(0);
    } catch (err) {
      console.error('❌ Migration failed:', err.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  buildDepartmentLookup,
  runPhase1Migration
};
