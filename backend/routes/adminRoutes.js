const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require('../controllers/adminVehicleController');
const {
  getRoutes,
  createRoute,
  updateRoute,
  deleteRoute,
} = require('../controllers/adminRouteController');
const {
  getSchedules,
  getScheduleBookings,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} = require('../controllers/adminScheduleController');
const {
  getDashboardStats,
  getAllBookings,
  exportBookingsCSV,
  adminCancelBooking,
} = require('../controllers/adminBookingController');

router.use(authMiddleware, adminMiddleware);

router.get('/dashboard/stats', getDashboardStats);

router.get('/vehicles', getVehicles);
router.post('/vehicles', createVehicle);
router.put('/vehicles/:id', updateVehicle);
router.delete('/vehicles/:id', deleteVehicle);

router.get('/routes', getRoutes);
router.post('/routes', createRoute);
router.put('/routes/:id', updateRoute);
router.delete('/routes/:id', deleteRoute);

router.get('/schedules', getSchedules);
router.get('/schedules/:id/bookings', getScheduleBookings);
router.post('/schedules', createSchedule);
router.put('/schedules/:id', updateSchedule);
router.delete('/schedules/:id', deleteSchedule);

router.get('/bookings', getAllBookings);
router.get('/bookings/export-csv', exportBookingsCSV);
router.put('/bookings/:id/cancel', adminCancelBooking);

module.exports = router;
