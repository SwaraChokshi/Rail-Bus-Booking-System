/**
 * Cron job that runs every minute to release expired seat locks.
 * Deletes rows from seat_locks where expires_at is in the past.
 */
const cron = require('node-cron');
const pool = require('../config/db');

const startSeatLockCleaner = () => {
  cron.schedule('* * * * *', async () => {
    try {
      const [result] = await pool.query(
        'DELETE FROM seat_locks WHERE expires_at < NOW()'
      );
      if (result.affectedRows > 0) {
        console.log(`[SeatLockCleaner] Released ${result.affectedRows} expired lock(s)`);
      }
    } catch (error) {
      console.error('[SeatLockCleaner] Error:', error.message);
    }
  });
  console.log('[SeatLockCleaner] Cron job started — runs every minute');
};

module.exports = { startSeatLockCleaner };
