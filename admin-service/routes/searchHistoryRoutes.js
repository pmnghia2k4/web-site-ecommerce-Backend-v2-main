const express = require('express');

const router = express.Router();
const searchHistoryController = require('../controllers/searchHistoryController');

router.get('/', searchHistoryController.listSearchHistory);
router.post('/', searchHistoryController.createSearchHistory);
router.get('/popular', searchHistoryController.getPopularSearches);

module.exports = router;

