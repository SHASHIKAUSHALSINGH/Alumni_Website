const multer = require('multer');

// Use memory storage to get buffer for Cloudinary / parsing
const storage = multer.memoryStorage();

// File filter - only allow images (used for profile photo uploads)
const imageFileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// File filter - allow Excel and CSV files (used for bulk import)
const excelFileFilter = (req, file, cb) => {
  const allowed = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel',                                           // .xls
    'text/csv',
    'application/csv',
    'text/plain',
  ];
  const name = (file.originalname || '').toLowerCase();
  const isAllowedMime = allowed.includes(file.mimetype);
  const isAllowedExt = name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv');

  if (isAllowedMime || isAllowedExt) {
    cb(null, true);
  } else {
    cb(new Error('Only Excel (.xlsx, .xls) or CSV files are allowed for bulk import!'), false);
  }
};

// Multer for image uploads (profile photos) — 5 MB limit
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter,
});

// Multer for Excel / CSV bulk import — 20 MB limit
const uploadExcel = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: excelFileFilter,
});

module.exports = upload;
module.exports.uploadExcel = uploadExcel;

