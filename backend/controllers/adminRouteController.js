/**
 * Admin route controller — CRUD for routes and intermediate stops.
 */
const pool = require('../config/db');

const getRoutes = async (req, res) => {
  try {
    const [routes] = await pool.query('SELECT * FROM routes ORDER BY source_city');
    const routesWithStops = await Promise.all(
      routes.map(async (route) => {
        const [stops] = await pool.query(
          'SELECT * FROM route_stops WHERE route_id = ? ORDER BY stop_order',
          [route.id]
        );
        return { ...route, stops };
      })
    );
    res.json({ routes: routesWithStops });
  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({ message: 'Server error fetching routes.' });
  }
};

const createRoute = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { source_city, destination_city, distance_km, estimated_duration, stops } = req.body;

    if (!source_city || !destination_city) {
      return res.status(400).json({ message: 'source_city and destination_city are required.' });
    }

    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO routes (source_city, destination_city, distance_km, estimated_duration) VALUES (?, ?, ?, ?)',
      [source_city, destination_city, distance_km || null, estimated_duration || null]
    );

    const routeId = result.insertId;

    if (stops && Array.isArray(stops)) {
      for (const stop of stops) {
        await connection.query(
          'INSERT INTO route_stops (route_id, stop_name, stop_order, distance_from_source) VALUES (?, ?, ?, ?)',
          [routeId, stop.stop_name, stop.stop_order, stop.distance_from_source || 0]
        );
      }
    }

    await connection.commit();
    res.status(201).json({ message: 'Route created successfully', route_id: routeId });
  } catch (error) {
    await connection.rollback();
    console.error('Create route error:', error);
    res.status(500).json({ message: 'Server error creating route.' });
  } finally {
    connection.release();
  }
};

const updateRoute = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { source_city, destination_city, distance_km, estimated_duration, stops } = req.body;

    await connection.beginTransaction();

    await connection.query(
      `UPDATE routes SET
        source_city = COALESCE(?, source_city),
        destination_city = COALESCE(?, destination_city),
        distance_km = COALESCE(?, distance_km),
        estimated_duration = COALESCE(?, estimated_duration)
       WHERE id = ?`,
      [source_city, destination_city, distance_km, estimated_duration, id]
    );

    if (stops && Array.isArray(stops)) {
      await connection.query('DELETE FROM route_stops WHERE route_id = ?', [id]);
      for (const stop of stops) {
        await connection.query(
          'INSERT INTO route_stops (route_id, stop_name, stop_order, distance_from_source) VALUES (?, ?, ?, ?)',
          [id, stop.stop_name, stop.stop_order, stop.distance_from_source || 0]
        );
      }
    }

    await connection.commit();
    res.json({ message: 'Route updated successfully.' });
  } catch (error) {
    await connection.rollback();
    console.error('Update route error:', error);
    res.status(500).json({ message: 'Server error updating route.' });
  } finally {
    connection.release();
  }
};

const deleteRoute = async (req, res) => {
  try {
    const { id } = req.params;
    const [schedules] = await pool.query(
      'SELECT id FROM schedules WHERE route_id = ? LIMIT 1',
      [id]
    );
    if (schedules.length > 0) {
      return res.status(400).json({ message: 'Cannot delete route with existing schedules.' });
    }
    await pool.query('DELETE FROM routes WHERE id = ?', [id]);
    res.json({ message: 'Route deleted successfully.' });
  } catch (error) {
    console.error('Delete route error:', error);
    res.status(500).json({ message: 'Server error deleting route.' });
  }
};

module.exports = { getRoutes, createRoute, updateRoute, deleteRoute };
