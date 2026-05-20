/**
 * Admin vehicle controller — CRUD for buses and trains.
 * Auto-generates seat records when a vehicle is created based on total_seats.
 */
const pool = require('../config/db');

const generateBusSeats = async (connection, vehicleId, totalSeats) => {
  const seatsPerRow = 4;
  const rows = Math.ceil(totalSeats / seatsPerRow);
  let seatCount = 0;
  const seatLabels = ['A', 'B', 'C', 'D'];

  for (let row = 1; row <= rows && seatCount < totalSeats; row++) {
    for (let col = 0; col < 4 && seatCount < totalSeats; col++) {
      const seatNumber = `${row}${seatLabels[col]}`;
      const seatType = col === 0 || col === 3 ? 'window' : col === 1 || col === 2 ? 'aisle' : 'middle';
      await connection.query(
        `INSERT INTO seats (vehicle_id, seat_number, seat_type, deck, seat_row_number, seat_column_number)
         VALUES (?, ?, ?, 'lower', ?, ?)`,
        [vehicleId, seatNumber, seatType, row, col + 1]
      );
      seatCount++;
    }
  }
};

const generateTrainSeats = async (connection, vehicleId, numCoaches, seatsPerCoach) => {
  const berthTypes = [
    { suffix: 'LB', type: 'lower', col: 1 },
    { suffix: 'MB', type: 'middle', col: 2 },
    { suffix: 'UB', type: 'upper', col: 3 },
    { suffix: 'SL', type: 'side_lower', col: 4 },
    { suffix: 'SU', type: 'side_upper', col: 5 },
  ];
  const berthsPerCompartment = 8;
  const compartmentsPerCoach = Math.ceil(seatsPerCoach / berthsPerCompartment);

  for (let coach = 1; coach <= numCoaches; coach++) {
    const coachNum = String(coach);
    let seatCount = 0;
    for (let comp = 1; comp <= compartmentsPerCoach && seatCount < seatsPerCoach; comp++) {
      for (const berth of berthTypes) {
        if (seatCount >= seatsPerCoach) break;
        const seatNumber = `C${coachNum}-${comp}${berth.suffix}`;
        await connection.query(
          `INSERT INTO seats (vehicle_id, seat_number, seat_type, deck, coach_number, seat_row_number, seat_column_number)
           VALUES (?, ?, ?, 'lower', ?, ?, ?)`,
          [vehicleId, seatNumber, berth.type, coachNum, comp, berth.col]
        );
        seatCount++;
      }
    }
  }
};

const getVehicles = async (req, res) => {
  try {
    const { type } = req.query;
    let query = 'SELECT * FROM vehicles';
    const params = [];
    if (type) {
      query += ' WHERE vehicle_type = ?';
      params.push(type);
    }
    query += ' ORDER BY created_at DESC';
    const [vehicles] = await pool.query(query, params);
    const parsed = vehicles.map((v) => ({
      ...v,
      amenities: typeof v.amenities === 'string' ? JSON.parse(v.amenities) : v.amenities,
    }));
    res.json({ vehicles: parsed });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ message: 'Server error fetching vehicles.' });
  }
};

const createVehicle = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const {
      vehicle_name,
      vehicle_number,
      vehicle_type,
      operator_name,
      bus_type,
      train_type,
      total_seats,
      amenities,
      num_coaches,
      seats_per_coach,
      train_classes,
    } = req.body;

    if (!vehicle_name || !vehicle_number || !vehicle_type) {
      return res.status(400).json({ message: 'vehicle_name, vehicle_number, and vehicle_type are required.' });
    }

    let seatCount = total_seats;
    if (vehicle_type === 'train') {
      seatCount = (num_coaches || 1) * (seats_per_coach || 72);
    }

    const amenitiesJson = JSON.stringify(amenities || train_classes || {});

    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO vehicles (vehicle_name, vehicle_number, vehicle_type, operator_name, bus_type, train_type, total_seats, amenities)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        vehicle_name,
        vehicle_number,
        vehicle_type,
        operator_name || null,
        bus_type || null,
        train_type || null,
        seatCount,
        amenitiesJson,
      ]
    );

    const vehicleId = result.insertId;

    if (vehicle_type === 'bus') {
      await generateBusSeats(connection, vehicleId, seatCount);
    } else {
      await generateTrainSeats(connection, vehicleId, num_coaches || 3, seats_per_coach || 72);
    }

    await connection.commit();
    res.status(201).json({ message: 'Vehicle created successfully', vehicle_id: vehicleId });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Vehicle number already exists.' });
    }
    console.error('Create vehicle error:', error);
    res.status(500).json({ message: 'Server error creating vehicle.' });
  } finally {
    connection.release();
  }
};

const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      vehicle_name,
      vehicle_number,
      operator_name,
      bus_type,
      train_type,
      amenities,
    } = req.body;

    const amenitiesJson = amenities ? JSON.stringify(amenities) : undefined;

    await pool.query(
      `UPDATE vehicles SET
        vehicle_name = COALESCE(?, vehicle_name),
        vehicle_number = COALESCE(?, vehicle_number),
        operator_name = COALESCE(?, operator_name),
        bus_type = COALESCE(?, bus_type),
        train_type = COALESCE(?, train_type),
        amenities = COALESCE(?, amenities)
       WHERE id = ?`,
      [vehicle_name, vehicle_number, operator_name, bus_type, train_type, amenitiesJson, id]
    );

    res.json({ message: 'Vehicle updated successfully.' });
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({ message: 'Server error updating vehicle.' });
  }
};

const deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const [bookings] = await pool.query(
      `SELECT b.id FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       WHERE s.vehicle_id = ? AND b.status = 'confirmed' LIMIT 1`,
      [id]
    );
    if (bookings.length > 0) {
      return res.status(400).json({ message: 'Cannot delete vehicle with active bookings.' });
    }
    await pool.query('DELETE FROM vehicles WHERE id = ?', [id]);
    res.json({ message: 'Vehicle deleted successfully.' });
  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({ message: 'Server error deleting vehicle.' });
  }
};

module.exports = { getVehicles, createVehicle, updateVehicle, deleteVehicle };
