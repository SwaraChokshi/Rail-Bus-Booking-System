const jwt = require('./backend/node_modules/jsonwebtoken');

async function run() {
  try {
    const token = jwt.sign({ id: 1, role: 'user' }, 'your_jwt_secret_key_change_in_production');
    
    console.log("Locking seat...");
    const res = await fetch('http://localhost:5002/api/seats/lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ schedule_id: 6, seat_ids: [15] })
    });
    console.log("Lock result status:", res.status);
    
    const pool = require('./backend/config/db');
    const [rows] = await pool.query('SELECT *, NOW() as current_time_db FROM seat_locks');
    console.log("Seat locks in DB right now:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}
require('dotenv').config({path: './backend/.env'});
run();
