/**
 * Search controller — find schedules by route, date, and vehicle type.
 * Returns available seat counts and pricing for each matching schedule.
 */
const pool = require('../config/db');

const searchSchedules = async (req, res) => {
  try {
    const { type, from, to, date } = req.query;

    if (!type || !from || !to || !date) {
      return res.status(400).json({ message: 'type, from, to, and date are required.' });
    }

    const vehicleType = type.toLowerCase() === 'train' ? 'train' : 'bus';

    const [schedules] = await pool.query(
      `SELECT 
        s.id AS schedule_id,
        s.departure_datetime,
        s.arrival_datetime,
        s.price_per_seat,
        s.status AS schedule_status,
        v.id AS vehicle_id,
        v.vehicle_name,
        v.vehicle_number,
        v.vehicle_type,
        v.bus_type,
        v.train_type,
        v.operator_name,
        v.total_seats,
        v.amenities,
        r.source_city,
        r.destination_city,
        r.distance_km,
        r.estimated_duration
      FROM schedules s
      JOIN vehicles v ON s.vehicle_id = v.id
      JOIN routes r ON s.route_id = r.id
      WHERE v.vehicle_type = ?
        AND LOWER(r.source_city) = LOWER(?)
        AND LOWER(r.destination_city) = LOWER(?)
        AND DATE(s.departure_datetime) = ?
        AND s.status = 'active'
      ORDER BY s.departure_datetime ASC`,
      [vehicleType, from.trim(), to.trim(), date]
    );

    const results = await Promise.all(
      schedules.map(async (schedule) => {
        const [bookedCount] = await pool.query(
          `SELECT COUNT(DISTINCT bp.seat_id) AS booked
           FROM booking_passengers bp
           JOIN bookings b ON bp.booking_id = b.id
           WHERE b.schedule_id = ? AND b.status = 'confirmed'`,
          [schedule.schedule_id]
        );

        const [lockedCount] = await pool.query(
          `SELECT COUNT(*) AS locked FROM seat_locks 
           WHERE schedule_id = ? AND expires_at > NOW()`,
          [schedule.schedule_id]
        );

        const booked = bookedCount[0]?.booked || 0;
        const locked = lockedCount[0]?.locked || 0;
        const available = schedule.total_seats - booked - locked;

        const dep = new Date(schedule.departure_datetime);
        const arr = new Date(schedule.arrival_datetime);
        const durationMs = arr - dep;
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const mins = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

        return {
          ...schedule,
          amenities: typeof schedule.amenities === 'string' ? JSON.parse(schedule.amenities) : schedule.amenities,
          booked_seats: booked,
          locked_seats: locked,
          available_seats: Math.max(0, available),
          duration: `${hours}h ${mins}m`,
        };
      })
    );

    res.json({ results, count: results.length });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Server error during search.' });
  }
};

const getCities = async (req, res) => {
  try {
    const [sources] = await pool.query('SELECT DISTINCT source_city AS city FROM routes');
    const [destinations] = await pool.query('SELECT DISTINCT destination_city AS city FROM routes');
    const citySet = new Set();
    sources.forEach((r) => citySet.add(r.city));
    destinations.forEach((r) => citySet.add(r.city));
    const cities = Array.from(citySet).sort();
    res.json({ cities });
  } catch (error) {
    console.error('Cities error:', error);
    res.status(500).json({ message: 'Server error fetching cities.' });
  }
};

const getPopularRoutes = async (req, res) => {
  try {
    const [routes] = await pool.query(
      `SELECT id, source_city, destination_city, distance_km, estimated_duration
       FROM routes ORDER BY id LIMIT 8`
    );
    res.json({ routes });
  } catch (error) {
    console.error('Popular routes error:', error);
    res.status(500).json({ message: 'Server error fetching popular routes.' });
  }
};

module.exports = { searchSchedules, getCities, getPopularRoutes };
