const multer = require('multer');
const path = require('path');
const env = require('../config/env');

const MAX_SIZE = parseInt(env.MAX_FILE_SIZE_MB || '5') * 1024 * 1024; // Convert MB to bytes

// Use memory storage — we'll upload to Supabase Storage directly
const storage = multer.memoryStorage();

/**
 * Sanitize filename to prevent path traversal and injection.
 */
function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '_')
    .slice(0, 100);
}

/**
 * File filter — only allow PDF and DOCX files.
 */
function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype;

  const allowed = ['.pdf', '.docx'];
  const allowedMimes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  if (!allowed.includes(ext) || !allowedMimes.includes(mime)) {
    return cb(new Error('Only PDF and DOCX files are allowed.'), false);
  }

  cb(null, true);
}

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter,
});

/**
 * Middleware to add sanitized filename to req.
 */
function withSanitizedFilename(req, res, next) {
  if (req.file) {
    req.file.sanitizedName = sanitizeFilename(req.file.originalname);
  }
  next();
}

/**
 * Multer error handler middleware.
 */
function handleUploadError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: `File too large. Maximum size is ${env.MAX_FILE_SIZE_MB}MB.` });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
}

module.exports = { upload, withSanitizedFilename, handleUploadError };
