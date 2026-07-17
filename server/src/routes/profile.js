const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, uploadAvatar, getProfileSkills } = require('../controllers/profileController');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.get('/skills', getProfileSkills);

module.exports = router;
