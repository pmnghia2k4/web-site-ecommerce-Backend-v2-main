const express = require('express');

const router = express.Router();
const preferenceController = require('../controllers/preferenceController');

router.get('/:userId', preferenceController.getPreferences);
router.put('/:userId', preferenceController.updatePreferences);

module.exports = router;


