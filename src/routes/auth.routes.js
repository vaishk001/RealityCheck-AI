const express = require('express');
const { register, login, demoLogin, me, updateMe } = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/demo', demoLogin);
router.get('/auth/me', requireAuth, me);
router.patch('/auth/me', requireAuth, updateMe);

module.exports = router;

