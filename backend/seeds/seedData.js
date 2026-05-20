/**
 * Seed script — populates database with admin, demo user, vehicles, routes, schedules, bookings.
 * Run: node seeds/seedData.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

const generateBusSeats = async (conn, vehicleId, totalSeats) => {
  const seatsPerRow = 4;
  const rows = Math.ceil(totalSeats / seatsPerRow);
  let seatCount = 0;
  const labels = ['A', 'B', 'C', 'D'];
  for (let row = 1; row <= rows && seatCount < totalSeats; row++) {
    for (let col = 0; col < 4 && seatCount < totalSeats; col++) {
      const seatType = col === 0 || col === 3 ? 'window' : 'aisle';
      await conn.query(
        `INSERT INTO seats (vehicle_id, seat_number, seat_type, deck, seat_row_number, seat_column_number)
         VALUES (?, ?, ?, 'lower', ?, ?)`,
        [vehicleId, `${row}${labels[col]}`, seatType, row, col + 1]
      );
      seatCount++;
    }
  }
};

const generateTrainSeats = async (conn, vehicleId, coaches, perCoach) => {
  const berths = [
    { s: 'LB', t: 'lower', c: 1 },
    { s: 'MB', t: 'middle', c: 2 },
    { s: 'UB', t: 'upper', c: 3 },
    { s: 'SL', t: 'side_lower', c: 4 },
    { s: 'SU', t: 'side_upper', c: 5 },
  ];
  for (let coach = 1; coach <= coaches; coach++) {
    let count = 0;
    const comps = Math.ceil(perCoach / 8);
    for (let comp = 1; comp <= comps && count < perCoach; comp++) {
      for (const b of berths) {
        if (count >= perCoach) break;
        await conn.query(
          `INSERT INTO seats (vehicle_id, seat_number, seat_type, deck, coach_number, seat_row_number, seat_column_number)
           VALUES (?, ?, ?, 'lower', ?, ?, ?)`,
          [vehicleId, `C${coach}-${comp}${b.s}`, b.t, String(coach), comp, b.c]
        );
        count++;
      }
    }
  }
};

const seed = async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  console.log('Creating database and tables...');
  const fs = require('fs');
  const schema = fs.readFileSync(require('path').join(__dirname, '../database/schema.sql'), 'utf8');
  await conn.query(schema);

  await conn.query('USE railbus_booking');

  console.log('Clearing existing data...');
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  const tables = [
    'booking_passengers', 'bookings', 'seat_locks', 'seats', 'schedules',
    'route_stops', 'routes', 'vehicles', 'users',
  ];
  for (const t of tables) {
    await conn.query(`TRUNCATE TABLE ${t}`);
  }
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('User@123', 10);

  const [adminRes] = await conn.query(
    `INSERT INTO users (full_name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)`,
    ['System Admin', 'admin@railbus.com', adminHash, '9999999999', 'admin']
  );
  const [userRes] = await conn.query(
    `INSERT INTO users (full_name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)`,
    ['Demo User', 'user@railbus.com', userHash, '9876543210', 'user']
  );
  const demoUserId = userRes.insertId;
  console.log('Users created.');

  const buses = [
    { name: 'Shivam AC Seater', number: 'GJ01AB1234', type: 'AC Seater', seats: 40, op: 'Shivam Travels', amenities: { wifi: true, charging: true } },
    { name: 'Patel Non-AC', number: 'GJ02CD5678', type: 'Non-AC Seater', seats: 45, op: 'Patel Travels', amenities: { water: true } },
    { name: 'Royal AC Sleeper', number: 'MH03EF9012', type: 'AC Sleeper', seats: 36, op: 'Royal Bus', amenities: { wifi: true, blanket: true, charging: true } },
    { name: 'Express Non-AC Sleeper', number: 'MH04GH3456', type: 'Non-AC Sleeper', seats: 40, op: 'Express Lines', amenities: { blanket: true } },
    { name: 'Volvo Multi-Axle', number: 'DL05IJ7890', type: 'Volvo AC Seater', seats: 44, op: 'Volvo Travels', amenities: { wifi: true, charging: true, snacks: true, water: true } },
  ];

  const busIds = [];
  for (const b of buses) {
    const [r] = await conn.query(
      `INSERT INTO vehicles (vehicle_name, vehicle_number, vehicle_type, operator_name, bus_type, total_seats, amenities)
       VALUES (?, ?, 'bus', ?, ?, ?, ?)`,
      [b.name, b.number, b.op, b.type, b.seats, JSON.stringify(b.amenities)]
    );
    await generateBusSeats(conn, r.insertId, b.seats);
    busIds.push(r.insertId);
  }

  const trains = [
    { name: 'Mumbai Rajdhani', number: '12951', type: 'Rajdhani', coaches: 3, perCoach: 40 },
    { name: 'Chennai Shatabdi', number: '12028', type: 'Shatabdi', coaches: 2, perCoach: 35 },
    { name: 'Bangalore Express', number: '12627', type: 'Express', coaches: 4, perCoach: 45 },
  ];

  const trainIds = [];
  for (const t of trains) {
    const total = t.coaches * t.perCoach;
    const [r] = await conn.query(
      `INSERT INTO vehicles (vehicle_name, vehicle_number, vehicle_type, operator_name, train_type, total_seats, amenities)
       VALUES (?, ?, 'train', 'Indian Railways', ?, ?, ?)`,
      [t.name, t.number, t.type, total, JSON.stringify({ classes: ['Sleeper', '3AC', '2AC'] })]
    );
    await generateTrainSeats(conn, r.insertId, t.coaches, t.perCoach);
    trainIds.push(r.insertId);
  }
  console.log('Vehicles and seats created.');

  const routeData = [
    { src: 'Ahmedabad', dest: 'Mumbai', km: 530, dur: '9h 30m', stops: ['Vadodara', 'Surat'] },
    { src: 'Mumbai', dest: 'Pune', km: 150, dur: '3h 30m', stops: ['Lonavala'] },
    { src: 'Delhi', dest: 'Jaipur', km: 280, dur: '5h 30m', stops: ['Gurgaon', 'Rewari'] },
    { src: 'Delhi', dest: 'Agra', km: 230, dur: '4h', stops: ['Mathura'] },
    { src: 'Bangalore', dest: 'Chennai', km: 350, dur: '6h', stops: ['Krishnagiri'] },
    { src: 'Hyderabad', dest: 'Bangalore', km: 570, dur: '10h', stops: ['Kurnool', 'Anantapur'] },
    { src: 'Kolkata', dest: 'Bhubaneswar', km: 440, dur: '7h 30m', stops: ['Kharagpur'] },
    { src: 'Chennai', dest: 'Coimbatore', km: 500, dur: '8h', stops: ['Salem', 'Erode'] },
  ];

  const routeIds = [];
  for (const r of routeData) {
    const [res] = await conn.query(
      'INSERT INTO routes (source_city, destination_city, distance_km, estimated_duration) VALUES (?, ?, ?, ?)',
      [r.src, r.dest, r.km, r.dur]
    );
    routeIds.push(res.insertId);
    let order = 1;
    for (const stop of r.stops) {
      await conn.query(
        'INSERT INTO route_stops (route_id, stop_name, stop_order, distance_from_source) VALUES (?, ?, ?, ?)',
        [res.insertId, stop, order++, Math.floor(r.km / (r.stops.length + 1)) * order]
      );
    }
  }
  console.log('Routes created.');

  const scheduleIds = [];
  const allVehicles = [...busIds.map((id, i) => ({ id, type: 'bus', price: 450 + i * 100 })), ...trainIds.map((id, i) => ({ id, type: 'train', price: 800 + i * 200 }))];

  for (let day = 0; day < 7; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    const dateStr = date.toISOString().split('T')[0];

    for (let ri = 0; ri < routeIds.length; ri++) {
      const vehicle = allVehicles[ri % allVehicles.length];
      const depHour = 6 + (ri % 4) * 4;
      const dep = `${dateStr} ${String(depHour).padStart(2, '0')}:00:00`;
      const arrHour = depHour + parseInt(routeData[ri].dur) || depHour + 5;
      const arr = `${dateStr} ${String(Math.min(arrHour, 23)).padStart(2, '0')}:30:00`;

      const [s] = await conn.query(
        `INSERT INTO schedules (vehicle_id, route_id, departure_datetime, arrival_datetime, price_per_seat)
         VALUES (?, ?, ?, ?, ?)`,
        [vehicle.id, routeIds[ri], dep, arr, vehicle.price]
      );
      scheduleIds.push({ id: s.insertId, vehicleId: vehicle.id, routeIdx: ri });
    }
  }
  console.log('Schedules created for next 7 days.');

  const year = new Date().getFullYear();
  let bookingCount = 0;

  for (let i = 0; i < 10 && i < scheduleIds.length; i++) {
    const sched = scheduleIds[i];
    const [seats] = await conn.query(
      'SELECT id, seat_number FROM seats WHERE vehicle_id = ? LIMIT 2',
      [sched.vehicleId]
    );
    if (seats.length < 2) continue;

    const [schedRow] = await conn.query('SELECT price_per_seat FROM schedules WHERE id = ?', [sched.id]);
    const price = parseFloat(schedRow[0].price_per_seat);
    const pnr = `BUS${year}${10001 + i}`;

    const [bRes] = await conn.query(
      `INSERT INTO bookings (pnr_number, user_id, schedule_id, total_amount, status) VALUES (?, ?, ?, ?, 'confirmed')`,
      [pnr, demoUserId, sched.id, price * 2]
    );

    const names = [['Rahul Sharma', 28, 'Male'], ['Priya Patel', 25, 'Female']];
    for (let j = 0; j < Math.min(2, seats.length); j++) {
      await conn.query(
        `INSERT INTO booking_passengers (booking_id, seat_id, passenger_name, passenger_age, passenger_gender)
         VALUES (?, ?, ?, ?, ?)`,
        [bRes.insertId, seats[j].id, names[j][0], names[j][1], names[j][2]]
      );
    }
    bookingCount++;
  }
  console.log(`Created ${bookingCount} sample bookings for demo user.`);

  await conn.end();
  console.log('\n=== Seed completed successfully ===');
  console.log('Admin: admin@railbus.com / Admin@123');
  console.log('User:  user@railbus.com / User@123');
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
