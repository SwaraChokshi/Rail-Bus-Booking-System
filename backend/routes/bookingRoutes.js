const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  confirmBooking,
  getMyBookings,
  getBookingByPNR,
  cancelBooking,
} = require('../controllers/bookingController');

router.post('/', authMiddleware, confirmBooking);
router.get('/my', authMiddleware, getMyBookings);
router.get('/:pnr', authMiddleware, getBookingByPNR);
router.put('/:id/cancel', authMiddleware, cancelBooking);

module.exports = router;
