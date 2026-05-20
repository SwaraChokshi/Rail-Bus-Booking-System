import { useState, useEffect } from 'react';

/**
 * Countdown timer for seat lock expiry.
 * Calls onExpire when timer reaches zero.
 */
const SeatLockTimer = ({ expiresAt, onExpire }) => {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    if (!expiresAt) return;

    const tick = () => {
      const diff = new Date(expiresAt) - new Date();
      if (diff <= 0) {
        setRemaining('00:00');
        onExpire?.();
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemaining(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  if (!expiresAt) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg font-medium text-center">
      Your seats are reserved for {remaining}
    </div>
  );
};

export default SeatLockTimer;
