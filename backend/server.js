/**
 * Express server entry point.
 * Mounts all API routes, enables CORS, starts seat lock cleanup cron.
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { startSeatLockCleaner } = require('./jobs/seatLockCleaner');

const authRoutes = require('./routes/authRoutes');
const searchRoutes = require('./routes/searchRoutes');
const seatRoutes = require('./routes/seatRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'RailBus Booking API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

startSeatLockCleaner();

app.listen(PORT, () => {
  console.log(`RailBus Booking API running on http://localhost:${PORT}`);
});
