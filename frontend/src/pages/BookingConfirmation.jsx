import { useLocation, Link, useNavigate } from 'react-router-dom';
import { downloadTicketPDF } from '../utils/ticketPDF';

const BookingConfirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const booking = state?.booking;

  if (!booking) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <p className="text-gray-600 mb-4">No booking data found.</p>
        <Link to="/my-bookings" className="text-primary font-medium">Go to My Bookings</Link>
      </div>
    );
  }

  const depDate = booking.departure_datetime?.split(' ')[0] || booking.departure_datetime?.split('T')[0];
  const depTime = booking.departure_datetime?.split(' ')[1]?.slice(0, 5) || '';

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white rounded-xl shadow-xl p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl text-green-600">✓</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h1>
        <p className="text-3xl font-bold text-primary mb-6">{booking.pnr_number}</p>

        <div className="text-left space-y-2 text-sm text-gray-700 mb-8 border-t pt-6">
          <p><strong>Vehicle:</strong> {booking.vehicle_name} ({booking.vehicle_number})</p>
          <p><strong>Route:</strong> {booking.source_city} → {booking.destination_city}</p>
          <p><strong>Date:</strong> {depDate}</p>
          <p><strong>Departure:</strong> {depTime}</p>
          <p><strong>Seats:</strong> {booking.passengers?.map((p) => p.seat_number).join(', ')}</p>
          <p><strong>Passengers:</strong> {booking.passengers?.map((p) => p.passenger_name).join(', ')}</p>
          <p><strong>Total Paid:</strong> ₹{parseFloat(booking.total_amount).toFixed(2)}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => downloadTicketPDF(booking)}
            className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-800 transition"
          >
            Download Ticket (PDF)
          </button>
          <button
            onClick={() => navigate('/my-bookings')}
            className="border border-primary text-primary px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-50 transition"
          >
            Go to My Bookings
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;
