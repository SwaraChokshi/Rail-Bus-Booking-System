/**
 * Passenger details form — one row per selected seat.
 */
const PassengerForm = ({ selectedSeats, passengers, onChange }) => {
  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-gray-800">Passenger Details</h4>
      {selectedSeats.map((seat, index) => (
        <div key={seat.id} className="border rounded-lg p-3 bg-gray-50">
          <p className="text-sm font-medium text-primary mb-2">Seat {seat.seat_number}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Full name"
              value={passengers[index]?.passenger_name || ''}
              onChange={(e) => onChange(index, 'passenger_name', e.target.value)}
              className="border bg-white text-gray-900 rounded px-3 py-2 text-sm"
              required
            />
            <input
              type="number"
              placeholder="Age"
              min="1"
              max="120"
              value={passengers[index]?.passenger_age || ''}
              onChange={(e) => onChange(index, 'passenger_age', e.target.value)}
              className="border bg-white text-gray-900 rounded px-3 py-2 text-sm"
              required
            />
            <select
              value={passengers[index]?.passenger_gender || ''}
              onChange={(e) => onChange(index, 'passenger_gender', e.target.value)}
              className="border bg-white text-gray-900 rounded px-3 py-2 text-sm"
              required
            >
              <option value="">Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      ))}
    </div>
  );
};

export default PassengerForm;
