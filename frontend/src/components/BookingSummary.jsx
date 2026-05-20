import PassengerForm from './PassengerForm';

/**
 * Right panel — selected seats, pricing, passenger form, proceed button.
 */
const BookingSummary = ({
  selectedSeats,
  pricePerSeat,
  passengers,
  onPassengerChange,
  onProceed,
  loading,
  schedule,
}) => {
  const total = selectedSeats.length * parseFloat(pricePerSeat || 0);

  return (
    <div className="bg-white rounded-xl shadow-lg p-5 sticky top-24">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Booking Summary</h3>

      {schedule && (
        <div className="text-sm text-gray-600 mb-4 pb-4 border-b">
          <p className="font-medium">{schedule.vehicle_name}</p>
          <p>{schedule.source_city} → {schedule.destination_city}</p>
          <p>₹{parseFloat(pricePerSeat).toFixed(0)} per seat</p>
        </div>
      )}

      {selectedSeats.length === 0 ? (
        <p className="text-gray-500 text-sm">Select up to 6 seats from the map</p>
      ) : (
        <>
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-700 mb-2">Selected Seats</p>
            <div className="flex flex-wrap gap-2">
              {selectedSeats.map((s) => (
                <span key={s.id} className="bg-blue-100 text-primary px-2 py-1 rounded text-sm font-medium">
                  {s.seat_number}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-1 text-sm mb-4 pb-4 border-b">
            <div className="flex justify-between">
              <span>Price per seat</span>
              <span>₹{parseFloat(pricePerSeat).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg text-primary">
              <span>Total</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>

          <PassengerForm
            selectedSeats={selectedSeats}
            passengers={passengers}
            onChange={onPassengerChange}
          />

          <button
            onClick={onProceed}
            disabled={loading || selectedSeats.length === 0}
            className="mt-6 w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Proceed to Book'}
          </button>
        </>
      )}
    </div>
  );
};

export default BookingSummary;
