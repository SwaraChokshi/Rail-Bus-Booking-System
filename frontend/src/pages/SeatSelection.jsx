import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import SeatMap from '../components/SeatMap';
import BookingSummary from '../components/BookingSummary';
import SeatLockTimer from '../components/SeatLockTimer';

const SeatSelection = () => {
  const { scheduleId } = useParams();
  const navigate = useNavigate();
  const [seats, setSeats] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [lockExpiry, setLockExpiry] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState(null);
  const [coaches, setCoaches] = useState([]);

  const fetchSeats = useCallback(async () => {
    try {
      const { data } = await api.get(`/seats/${scheduleId}`);
      setSeats(data.seats || []);
      setSchedule(data.schedule);
      setLockExpiry(data.lock_expiry);

      const coachSet = [...new Set((data.seats || []).map((s) => s.coach_number).filter(Boolean))].sort();
      setCoaches(coachSet);
      if (coachSet.length && !selectedCoach) setSelectedCoach(coachSet[0]);

      const myLocked = (data.seats || []).filter((s) => s.status === 'locked_by_me');
      if (myLocked.length) {
        setSelectedSeats(myLocked);
        setPassengers(
          myLocked.map(() => ({ passenger_name: '', passenger_age: '', passenger_gender: '' }))
        );
      }
    } catch {
      toast.error('Failed to load seats');
    } finally {
      setLoading(false);
    }
  }, [scheduleId, selectedCoach]);

  useEffect(() => {
    fetchSeats();
    const interval = setInterval(fetchSeats, 30000);
    return () => clearInterval(interval);
  }, [fetchSeats]);

  const lockSeats = async (seatList) => {
    try {
      const { data } = await api.post('/seats/lock', {
        schedule_id: parseInt(scheduleId, 10),
        seat_ids: seatList.map((s) => s.id),
      });
      setLockExpiry(data.expires_at);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not lock seats');
      fetchSeats();
    }
  };

  const handleSeatClick = async (seat) => {
    let updated;
    const isSelected = selectedSeats.find((s) => s.id === seat.id);

    if (isSelected) {
      updated = selectedSeats.filter((s) => s.id !== seat.id);
    } else {
      if (selectedSeats.length >= 6) {
        toast.error('Maximum 6 seats allowed');
        return;
      }
      updated = [...selectedSeats, seat];
    }

    setSelectedSeats(updated);
    setPassengers(
      updated.map((_, i) => passengers[i] || { passenger_name: '', passenger_age: '', passenger_gender: '' })
    );

    if (updated.length > 0) {
      await lockSeats(updated);
    } else {
      await api.delete(`/seats/lock/${scheduleId}`);
      setLockExpiry(null);
    }
  };

  const handlePassengerChange = (index, field, value) => {
    const updated = [...passengers];
    updated[index] = { ...updated[index], [field]: value };
    setPassengers(updated);
  };

  const handleProceed = async () => {
    for (const p of passengers) {
      if (!p.passenger_name || !p.passenger_age || !p.passenger_gender) {
        toast.error('Please fill all passenger details');
        return;
      }
    }

    setBookingLoading(true);
    try {
      const payload = {
        schedule_id: parseInt(scheduleId, 10),
        passengers: selectedSeats.map((seat, i) => ({
          seat_id: seat.id,
          passenger_name: passengers[i].passenger_name,
          passenger_age: parseInt(passengers[i].passenger_age, 10),
          passenger_gender: passengers[i].passenger_gender,
        })),
      };
      const { data } = await api.post('/bookings', payload);
      toast.success('Booking confirmed!');
      navigate('/booking-confirmation', { state: { booking: data.booking } });
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed';
      toast.error(msg);
      if (msg.includes('expired')) fetchSeats();
    } finally {
      setBookingLoading(false);
    }
  };

  const handleLockExpire = () => {
    toast.error('Seat lock expired. Please reselect your seats.');
    setSelectedSeats([]);
    setPassengers([]);
    setLockExpiry(null);
    fetchSeats();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Select Your Seats</h1>
        {schedule && (
          <p className="text-gray-600">
            {schedule.vehicle_name} • {schedule.source_city} → {schedule.destination_city}
          </p>
        )}
      </div>

      {lockExpiry && <div className="mb-4"><SeatLockTimer expiresAt={lockExpiry} onExpire={handleLockExpire} /></div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow p-4 md:p-6">
          <SeatMap
            seats={seats}
            vehicleType={schedule?.vehicle_type || 'bus'}
            selectedSeatIds={selectedSeats.map((s) => s.id)}
            onSeatClick={handleSeatClick}
            loading={loading}
            selectedCoach={selectedCoach}
            onCoachChange={setSelectedCoach}
            coaches={coaches}
          />
        </div>
        <div>
          <BookingSummary
            selectedSeats={selectedSeats}
            pricePerSeat={schedule?.price_per_seat}
            passengers={passengers}
            onPassengerChange={handlePassengerChange}
            onProceed={handleProceed}
            loading={bookingLoading}
            schedule={schedule}
          />
        </div>
      </div>
    </div>
  );
};

export default SeatSelection;
