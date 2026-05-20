const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getSeatsForSchedule, lockSeats, releaseLocks } = require('../controllers/seatController');

router.get('/:scheduleId', authMiddleware, getSeatsForSchedule);
router.post('/lock', authMiddleware, lockSeats);
router.delete('/lock/:scheduleId', authMiddleware, releaseLocks);

module.exports = router;
