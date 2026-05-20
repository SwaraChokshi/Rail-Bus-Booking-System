const jwt = require('jsonwebtoken');

async function run() {
  try {
    const token = jwt.sign({ id: 1, role: 'user' }, 'your_jwt_secret_key_change_in_production');
    const res = await fetch('http://localhost:5002/api/seats/lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ schedule_id: 6, seat_ids: [15] })
    });
    console.log("Status:", res.status);
  } catch(e) { console.error(e); }
}
run();
