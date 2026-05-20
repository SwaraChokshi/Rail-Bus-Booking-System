const express = require('express');
const router = express.Router();
const { searchSchedules, getCities, getPopularRoutes } = require('../controllers/searchController');

router.get('/', searchSchedules);
router.get('/cities', getCities);
router.get('/popular-routes', getPopularRoutes);

module.exports = router;
