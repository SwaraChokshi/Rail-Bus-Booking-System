/**
 * Booking controller — confirm bookings, view history, cancel with 24h rule.
 * Converts seat locks to confirmed booking_passengers on success.
 */
const pool = require('../config/db');
const { generatePNR } = require('../utils/pnrGenerator');

const confirmBooking = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { schedule_id, passengers } = req.body;
    const userId = req.user.id;

    if (!schedule_id || !passengers || !Array.isArray(passengers) || passengers.length === 0) {
      return res.status(400).json({ message: 'schedule_id and passengers array are required.' });
    }

    if (passengers.length > 6) {
      return res.status(400).json({ message: 'Maximum 6 passengers per booking.' });
    }

    await connection.beginTransaction();

    const [schedules] = await connection.query(
      `SELECT s.*, v.vehicle_type, v.vehicle_name, v.vehicle_number,
              r.source_city, r.destination_city
       FROM schedules s
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       WHERE s.id = ?`,
      [schedule_id]
    );

    if (schedules.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Schedule not found.' });
    }

    const schedule = schedules[0];
    const seatIds = passengers.map((p) => p.seat_id);

    for (const seatId of seatIds) {
      const [locks] = await connection.query(
        `SELECT id FROM seat_locks
         WHERE schedule_id = ? AND seat_id = ? AND user_id = ? AND expires_at > NOW()`,
        [schedule_id, seatId, userId]
      );
      if (locks.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          message: 'Session expired, please reselect seats. Your lock may have expired.',
        });
      }

      const [booked] = await connection.query(
        `SELECT bp.id FROM booking_passengers bp
         JOIN bookings b ON bp.booking_id = b.id
         WHERE b.schedule_id = ? AND bp.seat_id = ? AND b.status = 'confirmed'`,
        [schedule_id, seatId]
      );
      if (booked.length > 0) {
        await connection.rollback();
        return res.status(400).json({ message: 'One or more seats are no longer available.' });
      }
    }

    const totalAmount = parseFloat(schedule.price_per_seat) * passengers.length;
    const pnr = await generatePNR(schedule.vehicle_type);

    const [bookingResult] = await connection.query(
      `INSERT INTO bookings (pnr_number, user_id, schedule_id, total_amount, status)
       VALUES (?, ?, ?, ?, 'confirmed')`,
      [pnr, userId, schedule_id, totalAmount]
    );

    const bookingId = bookingResult.insertId;

    for (const passenger of passengers) {
      const { seat_id, passenger_name, passenger_age, passenger_gender } = passenger;
      if (!seat_id || !passenger_name || !passenger_age || !passenger_gender) {
        await connection.rollback();
        return res.status(400).json({ message: 'Each passenger must have seat_id, name, age, and gender.' });
      }

      await connection.query(
        `INSERT INTO booking_passengers (booking_id, seat_id, passenger_name, passenger_age, passenger_gender)
         VALUES (?, ?, ?, ?, ?)`,
        [bookingId, seat_id, passenger_name, passenger_age, passenger_gender]
      );
    }

    await connection.query(
      'DELETE FROM seat_locks WHERE schedule_id = ? AND user_id = ?',
      [schedule_id, userId]
    );

    await connection.commit();

    const [bookingDetail] = await pool.query(
      `SELECT b.*, s.departure_datetime, s.arrival_datetime, s.price_per_seat,
              v.vehicle_name, v.vehicle_number, v.vehicle_type,
              r.source_city, r.destination_city
       FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       WHERE b.id = ?`,
      [bookingId]
    );

    const [passengerDetails] = await pool.query(
      `SELECT bp.*, st.seat_number FROM booking_passengers bp
       JOIN seats st ON bp.seat_id = st.id
       WHERE bp.booking_id = ?`,
      [bookingId]
    );

    res.status(201).json({
      message: 'Booking confirmed successfully',
      booking: { ...bookingDetail[0], passengers: passengerDetails },
    });
  } catch (error) {
    await connection.rollback();
    console.error('Confirm booking error:', error);
    res.status(500).json({ message: 'Server error confirming booking.' });
  } finally {
    connection.release();
  }
};

const getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id;

    const [bookings] = await pool.query(
      `SELECT b.id, b.pnr_number, b.total_amount, b.status, b.booked_at, b.cancellation_reason,
              s.departure_datetime, s.arrival_datetime,
              v.vehicle_name, v.vehicle_number, v.vehicle_type,
              r.source_city, r.destination_city
       FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       WHERE b.user_id = ?
       ORDER BY b.booked_at DESC`,
      [userId]
    );

    const bookingsWithPassengers = await Promise.all(
      bookings.map(async (booking) => {
        const [passengers] = await pool.query(
          `SELECT bp.passenger_name, bp.passenger_age, bp.passenger_gender, st.seat_number
           FROM booking_passengers bp
           JOIN seats st ON bp.seat_id = st.id
           WHERE bp.booking_id = ?`,
          [booking.id]
        );
        return {
          ...booking,
          passengers,
          seats: passengers.map((p) => p.seat_number).join(', '),
          route: `${booking.source_city} → ${booking.destination_city}`,
          journey_date: booking.departure_datetime?.split(' ')[0] || booking.departure_datetime?.split('T')[0],
        };
      })
    );

    res.json({ bookings: bookingsWithPassengers });
  } catch (error) {
    console.error('My bookings error:', error);
    res.status(500).json({ message: 'Server error fetching bookings.' });
  }
};

const getBookingByPNR = async (req, res) => {
  try {
    const { pnr } = req.params;
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    let query = `
      SELECT b.*, s.departure_datetime, s.arrival_datetime, s.price_per_seat,
             v.vehicle_name, v.vehicle_number, v.vehicle_type, v.bus_type, v.train_type,
             r.source_city, r.destination_city, u.full_name AS user_name, u.email
      FROM bookings b
      JOIN schedules s ON b.schedule_id = s.id
      JOIN vehicles v ON s.vehicle_id = v.id
      JOIN routes r ON s.route_id = r.id
      JOIN users u ON b.user_id = u.id
      WHERE b.pnr_number = ?`;
    const params = [pnr];

    if (!isAdmin) {
      query += ' AND b.user_id = ?';
      params.push(userId);
    }

    const [bookings] = await pool.query(query, params);

    if (bookings.length === 0) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const [passengers] = await pool.query(
      `SELECT bp.*, st.seat_number FROM booking_passengers bp
       JOIN seats st ON bp.seat_id = st.id
       WHERE bp.booking_id = ?`,
      [bookings[0].id]
    );

    res.json({ booking: { ...bookings[0], passengers } });
  } catch (error) {
    console.error('Get booking by PNR error:', error);
    res.status(500).json({ message: 'Server error fetching booking.' });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const bookingId = req.params.id;
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const { reason } = req.body;

    const [bookings] = await pool.query(
      `SELECT b.*, s.departure_datetime FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       WHERE b.id = ?`,
      [bookingId]
    );

    if (bookings.length === 0) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const booking = bookings[0];

    if (!isAdmin && booking.user_id !== userId) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking.' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ message: 'Only confirmed bookings can be cancelled.' });
    }

    if (!isAdmin) {
      const departure = new Date(booking.departure_datetime);
      const now = new Date();
      const hoursUntilDeparture = (departure - now) / (1000 * 60 * 60);
      if (hoursUntilDeparture < 24) {
        return res.status(400).json({
          message: 'Bookings can only be cancelled more than 24 hours before departure.',
        });
      }
    }

    await pool.query(
      `UPDATE bookings SET status = 'cancelled', cancellation_reason = ? WHERE id = ?`,
      [reason || 'Cancelled by user', bookingId]
    );

    res.json({ message: 'Booking cancelled successfully. Seats have been released.' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ message: 'Server error cancelling booking.' });
  }
};

module.exports = {
  confirmBooking,
  getMyBookings,
  getBookingByPNR,
  cancelBooking,
};
