const pool = require('./config/db');

async function run() {
  try {
    const [rows1] = await pool.query('SELECT NOW() as n, UTC_TIMESTAMP() as u');
    console.log("From pool.query:", rows1[0]);

    await pool.query('CREATE TABLE IF NOT EXISTS test_tz (id INT AUTO_INCREMENT PRIMARY KEY, d1 TIMESTAMP DEFAULT CURRENT_TIMESTAMP, d2 TIMESTAMP NOT NULL)');
    await pool.query('INSERT INTO test_tz (d2) VALUES (DATE_ADD(NOW(), INTERVAL 5 MINUTE))');
    
    const [rows2] = await pool.query('SELECT * FROM test_tz ORDER BY id DESC LIMIT 1');
    console.log("Inserted row:", rows2[0]);
    process.exit(0);
  } catch(e) { console.error(e); process.exit(1); }
}
run();
