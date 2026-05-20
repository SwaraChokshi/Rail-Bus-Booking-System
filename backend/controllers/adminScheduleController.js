/**
 * Admin schedule controller — CRUD for vehicle schedules on routes.
 * Supports recurring days by creating one schedule per selected day in range.
 */
const pool = require('../config/db');

const getSchedules = async (req, res) => {
  try {
    const [schedules] = await pool.query(
      `SELECT s.*, v.vehicle_name, v.vehicle_number, v.vehicle_type, v.bus_type,
              r.source_city, r.destination_city
       FROM schedules s
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       ORDER BY s.departure_datetime DESC`
    );
    res.json({ schedules });
  } catch (error) {
    console.error('Get schedules error:', error);
    res.status(500).json({ message: 'Server error fetching schedules.' });
  }
};

const getScheduleBookings = async (req, res) => {
  try {
    const { id } = req.params;
    const [bookings] = await pool.query(
      `SELECT b.*, u.full_name, u.email
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       WHERE b.schedule_id = ?
       ORDER BY b.booked_at DESC`,
      [id]
    );
    res.json({ bookings });
  } catch (error) {
    console.error('Schedule bookings error:', error);
    res.status(500).json({ message: 'Server error fetching schedule bookings.' });
  }
};

const createSchedule = async (req, res) => {
  try {
    const {
      vehicle_id,
      route_id,
      departure_datetime,
      arrival_datetime,
      price_per_seat,
      days_of_operation,
      recurring_end_date,
    } = req.body;

    if (!vehicle_id || !route_id || !departure_datetime || !arrival_datetime || !price_per_seat) {
      return res.status(400).json({
        message: 'vehicle_id, route_id, departure_datetime, arrival_datetime, and price_per_seat are required.',
      });
    }

    const createdIds = [];
    const dayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };

    if (days_of_operation && Array.isArray(days_of_operation) && days_of_operation.length > 0 && recurring_end_date) {
      const start = new Date(departure_datetime);
      const end = new Date(recurring_end_date);
      const arrStart = new Date(arrival_datetime);
      const duration = arrStart - start;

      const selectedDays = days_of_operation.map((d) => dayMap[d]).filter((d) => d !== undefined);

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        if (selectedDays.includes(d.getDay())) {
          const dep = new Date(d);
          dep.setHours(start.getHours(), start.getMinutes(), 0);
          const arr = new Date(dep.getTime() + duration);
          const depStr = dep.toISOString().slice(0, 19).replace('T', ' ');
          const arrStr = arr.toISOString().slice(0, 19).replace('T', ' ');

          const [result] = await pool.query(
            `INSERT INTO schedules (vehicle_id, route_id, departure_datetime, arrival_datetime, price_per_seat)
             VALUES (?, ?, ?, ?, ?)`,
            [vehicle_id, route_id, depStr, arrStr, price_per_seat]
          );
          createdIds.push(result.insertId);
        }
      }
    } else {
      const depStr = new Date(departure_datetime).toISOString().slice(0, 19).replace('T', ' ');
      const arrStr = new Date(arrival_datetime).toISOString().slice(0, 19).replace('T', ' ');
      const [result] = await pool.query(
        `INSERT INTO schedules (vehicle_id, route_id, departure_datetime, arrival_datetime, price_per_seat)
         VALUES (?, ?, ?, ?, ?)`,
        [vehicle_id, route_id, depStr, arrStr, price_per_seat]
      );
      createdIds.push(result.insertId);
    }

    res.status(201).json({
      message: `Created ${createdIds.length} schedule(s) successfully`,
      schedule_ids: createdIds,
    });
  } catch (error) {
    console.error('Create schedule error:', error);
    res.status(500).json({ message: 'Server error creating schedule.' });
  }
};

const updateSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const { departure_datetime, arrival_datetime, price_per_seat, status } = req.body;

    await pool.query(
      `UPDATE schedules SET
        departure_datetime = COALESCE(?, departure_datetime),
        arrival_datetime = COALESCE(?, arrival_datetime),
        price_per_seat = COALESCE(?, price_per_seat),
        status = COALESCE(?, status)
       WHERE id = ?`,
      [departure_datetime, arrival_datetime, price_per_seat, status, id]
    );

    res.json({ message: 'Schedule updated successfully.' });
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({ message: 'Server error updating schedule.' });
  }
};

const deleteSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const [bookings] = await pool.query(
      "SELECT id FROM bookings WHERE schedule_id = ? AND status = 'confirmed' LIMIT 1",
      [id]
    );
    if (bookings.length > 0) {
      return res.status(400).json({ message: 'Cannot delete schedule with confirmed bookings.' });
    }
    await pool.query('DELETE FROM schedules WHERE id = ?', [id]);
    res.json({ message: 'Schedule deleted successfully.' });
  } catch (error) {
    console.error('Delete schedule error:', error);
    res.status(500).json({ message: 'Server error deleting schedule.' });
  }
};

module.exports = {
  getSchedules,
  getScheduleBookings,
  createSchedule,
  updateSchedule,
  deleteSchedule,
};
