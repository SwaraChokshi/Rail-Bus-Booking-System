/**
 * Admin booking controller — list/filter bookings, cancel, export CSV, dashboard stats.
 */
const pool = require('../config/db');
const { Parser } = require('json2csv');

const getDashboardStats = async (req, res) => {
  try {
    const [buses] = await pool.query("SELECT COUNT(*) AS count FROM vehicles WHERE vehicle_type = 'bus'");
    const [trains] = await pool.query("SELECT COUNT(*) AS count FROM vehicles WHERE vehicle_type = 'train'");

    const [todayBookings] = await pool.query(
      `SELECT COUNT(*) AS count FROM bookings WHERE DATE(booked_at) = CURDATE() AND status = 'confirmed'`
    );

    const [monthRevenue] = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM bookings
       WHERE status = 'confirmed' AND MONTH(booked_at) = MONTH(CURDATE()) AND YEAR(booked_at) = YEAR(CURDATE())`
    );

    const [bookingsPerDay] = await pool.query(
      `SELECT DATE(booked_at) AS date, COUNT(*) AS count
       FROM bookings WHERE booked_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND status = 'confirmed'
       GROUP BY DATE(booked_at) ORDER BY date`
    );

    const [revenuePerMonth] = await pool.query(
      `SELECT DATE_FORMAT(booked_at, '%Y-%m') AS month, SUM(total_amount) AS revenue
       FROM bookings WHERE status = 'confirmed' AND booked_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY DATE_FORMAT(booked_at, '%Y-%m') ORDER BY month`
    );

    const [byVehicleType] = await pool.query(
      `SELECT v.vehicle_type, COUNT(b.id) AS count
       FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       JOIN vehicles v ON s.vehicle_id = v.id
       WHERE b.status = 'confirmed'
       GROUP BY v.vehicle_type`
    );

    const [recentBookings] = await pool.query(
      `SELECT b.pnr_number, b.total_amount, b.status, b.booked_at,
              u.full_name, v.vehicle_name, r.source_city, r.destination_city, s.departure_datetime
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN schedules s ON b.schedule_id = s.id
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       ORDER BY b.booked_at DESC LIMIT 10`
    );

    res.json({
      stats: {
        total_buses: buses[0].count,
        total_trains: trains[0].count,
        bookings_today: todayBookings[0].count,
        revenue_this_month: parseFloat(monthRevenue[0].revenue),
      },
      charts: {
        bookings_per_day: bookingsPerDay,
        revenue_per_month: revenuePerMonth,
        by_vehicle_type: byVehicleType,
      },
      recent_bookings: recentBookings,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Server error fetching dashboard stats.' });
  }
};

const getAllBookings = async (req, res) => {
  try {
    const { date, route, status, vehicle_type } = req.query;

    let query = `
      SELECT b.*, u.full_name, u.email,
             s.departure_datetime, s.arrival_datetime,
             v.vehicle_name, v.vehicle_number, v.vehicle_type,
             r.source_city, r.destination_city
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN schedules s ON b.schedule_id = s.id
      JOIN vehicles v ON s.vehicle_id = v.id
      JOIN routes r ON s.route_id = r.id
      WHERE 1=1`;
    const params = [];

    if (date) {
      query += ' AND DATE(s.departure_datetime) = ?';
      params.push(date);
    }
    if (route) {
      query += ' AND (LOWER(r.source_city) LIKE ? OR LOWER(r.destination_city) LIKE ?)';
      params.push(`%${route.toLowerCase()}%`, `%${route.toLowerCase()}%`);
    }
    if (status) {
      query += ' AND b.status = ?';
      params.push(status);
    }
    if (vehicle_type) {
      query += ' AND v.vehicle_type = ?';
      params.push(vehicle_type);
    }

    query += ' ORDER BY b.booked_at DESC';

    const [bookings] = await pool.query(query, params);

    const bookingsWithPassengers = await Promise.all(
      bookings.map(async (booking) => {
        const [passengers] = await pool.query(
          `SELECT bp.passenger_name, st.seat_number FROM booking_passengers bp
           JOIN seats st ON bp.seat_id = st.id WHERE bp.booking_id = ?`,
          [booking.id]
        );
        return {
          ...booking,
          passenger_names: passengers.map((p) => p.passenger_name).join('; '),
          seats: passengers.map((p) => p.seat_number).join(', '),
          route: `${booking.source_city} → ${booking.destination_city}`,
        };
      })
    );

    res.json({ bookings: bookingsWithPassengers });
  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({ message: 'Server error fetching bookings.' });
  }
};

const exportBookingsCSV = async (req, res) => {
  try {
    const [bookings] = await pool.query(
      `SELECT b.pnr_number, b.total_amount, b.status, b.booked_at,
              u.full_name,
              v.vehicle_name, v.vehicle_number, v.vehicle_type,
              r.source_city, r.destination_city, s.departure_datetime
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN schedules s ON b.schedule_id = s.id
       JOIN vehicles v ON s.vehicle_id = v.id
       JOIN routes r ON s.route_id = r.id
       ORDER BY b.booked_at DESC`
    );

    const rows = await Promise.all(
      bookings.map(async (b) => {
        const [passengers] = await pool.query(
          `SELECT passenger_name FROM booking_passengers WHERE booking_id = (
            SELECT id FROM bookings WHERE pnr_number = ?
          )`,
          [b.pnr_number]
        );
        return {
          PNR: b.pnr_number,
          'Passenger Names': passengers.map((p) => p.passenger_name).join('; '),
          Route: `${b.source_city} to ${b.destination_city}`,
          Date: b.departure_datetime?.split(' ')[0] || b.departure_datetime?.split('T')[0],
          Vehicle: `${b.vehicle_name} (${b.vehicle_number})`,
          Amount: b.total_amount,
          Status: b.status,
        };
      })
    );

    const parser = new Parser();
    const csv = parser.parse(rows);
    res.header('Content-Type', 'text/csv');
    res.attachment('bookings_export.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ message: 'Server error exporting bookings.' });
  }
};

const adminCancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [id]);
    if (bookings.length === 0) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (bookings[0].status !== 'confirmed') {
      return res.status(400).json({ message: 'Only confirmed bookings can be cancelled.' });
    }

    await pool.query(
      `UPDATE bookings SET status = 'cancelled', cancellation_reason = ? WHERE id = ?`,
      [reason || 'Cancelled by admin', id]
    );

    res.json({ message: 'Booking cancelled by admin. Seats released.' });
  } catch (error) {
    console.error('Admin cancel booking error:', error);
    res.status(500).json({ message: 'Server error cancelling booking.' });
  }
};

module.exports = {
  getDashboardStats,
  getAllBookings,
  exportBookingsCSV,
  adminCancelBooking,
};
