const express = require('express');
const { scanUrl, scanText, scanEmail, scanFile } = require('../controllers/scan.controller');
const { upload } = require('../middlewares/upload.middleware');
const { optionalAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/scan-url', optionalAuth, scanUrl);
router.post('/scan-text', optionalAuth, scanText);
router.post('/scan-email', optionalAuth, scanEmail);
router.post('/scan-file', optionalAuth, upload.single('file'), scanFile);

module.exports = router;
