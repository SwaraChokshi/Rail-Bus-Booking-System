/**
 * Seat controller — fetch seat map with availability, lock/unlock seats.
 * Status: available | booked | locked (by others) | locked_by_me
 */
const pool = require('../config/db');

const LOCK_MINUTES = parseInt(process.env.SEAT_LOCK_MINUTES, 10) || 5;

const getSeatsForSchedule = async (req, res) => {
  try {
    const scheduleId = req.params.scheduleId;
    const userId = req.user?.id;

    const [schedules] = await pool.query(
      `SELECT s.*, v.vehicle_type, v.total_seats, v.vehicle_name, v.vehicle_number,
              v.bus_type, v.train_type, r.source_city, r.destination_city
       FROM schedules s
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       WHERE s.id = ?`,
      [scheduleId]
    );

    if (schedules.length === 0) {
      return res.status(404).json({ message: 'Schedule not found.' });
    }

    const schedule = schedules[0];
    const vehicleId = schedule.vehicle_id;

    const [seats] = await pool.query(
      `SELECT id, seat_number, seat_type, deck, coach_number, seat_row_number, seat_column_number
       FROM seats WHERE vehicle_id = ? ORDER BY coach_number, seat_row_number, seat_column_number, seat_number`,
      [vehicleId]
    );

    const [bookedSeats] = await pool.query(
      `SELECT bp.seat_id FROM booking_passengers bp
       JOIN bookings b ON bp.booking_id = b.id
       WHERE b.schedule_id = ? AND b.status = 'confirmed'`,
      [scheduleId]
    );
    const bookedSet = new Set(bookedSeats.map((b) => b.seat_id));

    const [locks] = await pool.query(
      `SELECT seat_id, user_id, expires_at FROM seat_locks
       WHERE schedule_id = ? AND expires_at > NOW()`,
      [scheduleId]
    );

    const lockMap = {};
    locks.forEach((l) => {
      lockMap[l.seat_id] = { user_id: l.user_id, expires_at: l.expires_at };
    });

    const seatsWithStatus = seats.map((seat) => {
      let status = 'available';
      if (bookedSet.has(seat.id)) {
        status = 'booked';
      } else if (lockMap[seat.id]) {
        status = lockMap[seat.id].user_id === userId ? 'locked_by_me' : 'locked';
      }
      return { ...seat, status };
    });

    let myLockExpiry = null;
    if (userId) {
      const myLocks = locks.filter((l) => l.user_id === userId);
      if (myLocks.length > 0) {
        myLockExpiry = myLocks.reduce((latest, l) =>
          new Date(l.expires_at) > new Date(latest) ? l.expires_at : latest,
        myLocks[0].expires_at);
      }
    }

    res.json({
      schedule: {
        id: schedule.id,
        departure_datetime: schedule.departure_datetime,
        arrival_datetime: schedule.arrival_datetime,
        price_per_seat: schedule.price_per_seat,
        vehicle_type: schedule.vehicle_type,
        vehicle_name: schedule.vehicle_name,
        vehicle_number: schedule.vehicle_number,
        bus_type: schedule.bus_type,
        train_type: schedule.train_type,
        source_city: schedule.source_city,
        destination_city: schedule.destination_city,
      },
      seats: seatsWithStatus,
      lock_expiry: myLockExpiry,
    });
  } catch (error) {
    console.error('Get seats error:', error);
    res.status(500).json({ message: 'Server error fetching seats.' });
  }
};

const lockSeats = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { schedule_id, seat_ids } = req.body;
    const userId = req.user.id;

    if (!schedule_id || !seat_ids || !Array.isArray(seat_ids) || seat_ids.length === 0) {
      return res.status(400).json({ message: 'schedule_id and seat_ids array are required.' });
    }

    if (seat_ids.length > 6) {
      return res.status(400).json({ message: 'Maximum 6 seats can be selected at once.' });
    }

    await connection.beginTransaction();

    for (const seatId of seat_ids) {
      const [booked] = await connection.query(
        `SELECT bp.id FROM booking_passengers bp
         JOIN bookings b ON bp.booking_id = b.id
         WHERE b.schedule_id = ? AND bp.seat_id = ? AND b.status = 'confirmed'`,
        [schedule_id, seatId]
      );
      if (booked.length > 0) {
        await connection.rollback();
        return res.status(400).json({ message: `Seat is already booked.` });
      }

      const [otherLocks] = await connection.query(
        `SELECT id, user_id FROM seat_locks
         WHERE schedule_id = ? AND seat_id = ? AND expires_at > NOW()`,
        [schedule_id, seatId]
      );

      if (otherLocks.length > 0 && otherLocks[0].user_id !== userId) {
        await connection.rollback();
        return res.status(400).json({ message: 'Seat is being booked by someone else.' });
      }
    }

    await connection.query(
      'DELETE FROM seat_locks WHERE schedule_id = ? AND user_id = ?',
      [schedule_id, userId]
    );

    const expiresAt = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);

    for (const seatId of seat_ids) {
      await connection.query(
        `INSERT INTO seat_locks (seat_id, schedule_id, user_id, expires_at)
         VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))
         ON DUPLICATE KEY UPDATE expires_at = DATE_ADD(NOW(), INTERVAL ? MINUTE), locked_at = NOW()`,
        [seatId, schedule_id, userId, LOCK_MINUTES, LOCK_MINUTES]
      );
    }

    await connection.commit();

    res.json({
      message: 'Seats locked successfully',
      expires_at: expiresAt.toISOString(),
      lock_minutes: LOCK_MINUTES,
    });
  } catch (error) {
    await connection.rollback();
    console.error('Lock seats error:', error);
    res.status(500).json({ message: 'Server error locking seats.' });
  } finally {
    connection.release();
  }
};

const releaseLocks = async (req, res) => {
  try {
    const scheduleId = req.params.scheduleId;
    const userId = req.user.id;

    await pool.query(
      'DELETE FROM seat_locks WHERE schedule_id = ? AND user_id = ?',
      [scheduleId, userId]
    );

    res.json({ message: 'Locks released successfully.' });
  } catch (error) {
    console.error('Release locks error:', error);
    res.status(500).json({ message: 'Server error releasing locks.' });
  }
};

module.exports = { getSeatsForSchedule, lockSeats, releaseLocks };
