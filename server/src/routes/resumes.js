const express = require('express');
const router = express.Router();
const { upload, withSanitizedFilename, handleUploadError } = require('../middleware/upload');
const { uploadResume, getResumes, getResume, updateResume, deleteResume, setPrimary } = require('../controllers/resumeController');

router.post('/upload', upload.single('resume'), withSanitizedFilename, handleUploadError, uploadResume);
router.get('/', getResumes);
router.get('/:id', getResume);
router.put('/:id', updateResume);
router.delete('/:id', deleteResume);
router.post('/:id/set-primary', setPrimary);

module.exports = router;
