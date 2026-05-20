/**
 * Generates unique PNR numbers in format BUS2026XXXXX or TRN2026XXXXX.
 * Retries until a unique PNR is confirmed in the database.
 */
const pool = require('../config/db');

const generatePNR = async (vehicleType) => {
  const prefix = vehicleType === 'train' ? 'TRN' : 'BUS';
  const year = new Date().getFullYear();
  let pnr;
  let isUnique = false;
  let attempts = 0;

  while (!isUnique && attempts < 20) {
    const randomPart = Math.floor(10000 + Math.random() * 90000);
    pnr = `${prefix}${year}${randomPart}`;

    const [existing] = await pool.query(
      'SELECT id FROM bookings WHERE pnr_number = ?',
      [pnr]
    );

    if (existing.length === 0) {
      isUnique = true;
    }
    attempts++;
  }

  if (!isUnique) {
    throw new Error('Failed to generate unique PNR');
  }

  return pnr;
};

module.exports = { generatePNR };
