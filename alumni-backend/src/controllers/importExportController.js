const xlsx = require('xlsx');
const Alumni = require('../models/Alumni');
const ImportHistory = require('../models/ImportHistory');
const { buildAdminAlumniQuery } = require('./adminController');
const { resolveAdminInstitutionFilter } = require('../middleware/rbac');
const {
  analyzeImportFile,
  commitAnalyzedImport,
  escapeFormulaCell
} = require('../services/bulkImportService');
const { logAuditEvent } = require('../services/auditLogger');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

const parseColumnMapping = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

/**
 * POST /api/admin/import/preview - Staged upload parse, column mapping, validation & duplicate preview
 */
const previewImport = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an Excel (.xlsx/.xls) or CSV file', HTTP_STATUS.BAD_REQUEST);
    }

    const analysis = await analyzeImportFile({
      buffer: req.file.buffer,
      fileName: req.file.originalname || 'upload.csv',
      defaultInstitutionId: req.body?.institutionId || null,
      columnMapping: parseColumnMapping(req.body?.columnMapping),
      admin: req.admin
    });

    return sendSuccess(res, {
      fileName: analysis.fileName,
      fileHash: analysis.fileHash,
      detectedHeaders: analysis.detectedHeaders,
      summary: analysis.summary,
      previewRows: analysis.previewRows,
      errorRows: analysis.errorRows,
      errorReportCsv: analysis.errorReportCsv
    });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, err.statusCode);
    }
    console.error('Error previewing import:', err);
    return sendError(res, err.message || 'Failed to parse spreadsheet', HTTP_STATUS.BAD_REQUEST);
  }
};

/**
 * POST /api/admin/import/commit - Commit valid non-duplicate rows and record ImportHistory
 */
const commitImport = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an Excel (.xlsx/.xls) or CSV file', HTTP_STATUS.BAD_REQUEST);
    }

    const defaultInstitutionId = req.body?.institutionId || null;
    const analysis = await analyzeImportFile({
      buffer: req.file.buffer,
      fileName: req.file.originalname || 'upload.csv',
      defaultInstitutionId,
      columnMapping: parseColumnMapping(req.body?.columnMapping),
      admin: req.admin
    });

    const result = await commitAnalyzedImport({
      analysis,
      defaultInstitutionId,
      admin: req.admin,
      req
    });

    return sendSuccess(res, result, HTTP_STATUS.OK, 'Import completed');
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, err.statusCode);
    }
    console.error('Error committing import:', err);
    return sendError(res, err.message || 'Failed to execute import', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/admin/import/history - Audit trail of spreadsheet imports
 */
const getImportHistory = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const history = await ImportHistory.find(scope.filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('institutionId', 'name shortName slug');

    return sendSuccess(res, history);
  } catch (err) {
    console.error('Error fetching import history:', err);
    return sendError(res, 'Failed to fetch import history', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/admin/export - Export filtered or selected alumni as CSV or Excel with formula-injection protection
 */
const exportAlumni = async (req, res) => {
  try {
    const format = String(req.query.format || 'csv').toLowerCase() === 'xlsx' ? 'xlsx' : 'csv';
    const built = buildAdminAlumniQuery(req.admin, req.query);
    if (!built.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }

    let queryFilter = built.filter;
    if (typeof req.query.ids === 'string' && req.query.ids.trim()) {
      const idList = req.query.ids
        .split(',')
        .map((id) => id.trim())
        .filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
      if (idList.length > 0) {
        queryFilter = Object.keys(queryFilter).length > 0
          ? { $and: [queryFilter, { _id: { $in: idList } }] }
          : { _id: { $in: idList } };
      }
    }

    const records = await Alumni.find(queryFilter)
      .sort({ createdAt: -1 })
      .populate('institutionId', 'name shortName institutionCode')
      .lean();

    const rows = records.map((r) => ({
      'Public ID': escapeFormulaCell(r.publicId || ''),
      'Full Name': escapeFormulaCell(r.name || ''),
      Email: escapeFormulaCell(r.email || ''),
      Phone: escapeFormulaCell(r.phone || r.mobile || ''),
      Institution: escapeFormulaCell(r.institutionId?.shortName || r.institutionId?.name || 'Unassigned'),
      Department: escapeFormulaCell(r.department || ''),
      'Graduation Year': escapeFormulaCell(r.batch || ''),
      'Enrollment Number': escapeFormulaCell(r.enrollmentNumber || ''),
      'Employment Sector': escapeFormulaCell(r.employmentSector || r.employmentType || ''),
      Designation: escapeFormulaCell(r.currentDesignation || r.role || ''),
      Company: escapeFormulaCell(r.currentCompany || r.company || ''),
      City: escapeFormulaCell(r.currentCity || r.location || ''),
      LinkedIn: escapeFormulaCell(r.linkedInUrl || r.linkedin || ''),
      'Approval Status': escapeFormulaCell(r.approvalStatus || r.status || ''),
      'Visibility Status': escapeFormulaCell(r.visibilityStatus || 'PUBLISHED')
    }));

    await logAuditEvent({
      req,
      action: 'DATA_EXPORTED',
      entityType: 'Alumni',
      summary: `${req.admin.username} exported ${rows.length} alumni records (${format.toUpperCase()})`,
      metadata: { format, count: rows.length }
    });

    if (format === 'xlsx') {
      const wb = xlsx.utils.book_new();
      const ws = xlsx.utils.json_to_sheet(rows);
      xlsx.utils.book_append_sheet(wb, ws, 'Alumni');
      const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="alumni-export.xlsx"');
      return res.status(HTTP_STATUS.OK).send(buf);
    }

    const headers = rows.length > 0
      ? Object.keys(rows[0])
      : ['Public ID', 'Full Name', 'Email', 'Phone', 'Institution', 'Department', 'Graduation Year'];

    const csvLines = [
      headers.map((h) => `"${h}"`).join(','),
      ...rows.map((row) =>
        headers
          .map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="alumni-export.csv"');
    return res.status(HTTP_STATUS.OK).send(csvLines.join('\n'));
  } catch (err) {
    console.error('Error exporting alumni:', err);
    return sendError(res, 'Failed to export alumni', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  previewImport,
  commitImport,
  getImportHistory,
  exportAlumni
};
