import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { downloadTicketPDF } from '../utils/ticketPDF';

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [viewBooking, setViewBooking] = useState(null);

  const fetchBookings = () => {
    api
      .get('/bookings/my')
      .then(({ data }) => setBookings(data.bookings || []))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const canCancel = (booking) => {
    if (booking.status !== 'confirmed') return false;
    const departure = new Date(booking.departure_datetime);
    const hours = (departure - new Date()) / (1000 * 60 * 60);
    return hours > 24;
  };

  const handleCancel = async () => {
    setCancelLoading(true);
    try {
      await api.put(`/bookings/${cancelId}/cancel`, { reason: 'Cancelled by user' });
      toast.success('Booking cancelled');
      setCancelId(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    } finally {
      setCancelLoading(false);
    }
  };

  const handleViewTicket = async (pnr) => {
    try {
      const { data } = await api.get(`/bookings/${pnr}`);
      setViewBooking(data.booking);
    } catch {
      toast.error('Could not load ticket');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Bookings</h1>

      {loading ? (
        <div className="skeleton h-64 rounded-xl" />
      ) : bookings.length === 0 ? (
        <p className="text-gray-500 text-center py-12">No bookings yet.</p>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['PNR', 'Route', 'Date', 'Vehicle', 'Seats', 'Amount', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left font-semibold text-gray-700">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{b.pnr_number}</td>
                  <td className="px-4 py-3">{b.route}</td>
                  <td className="px-4 py-3">{b.journey_date}</td>
                  <td className="px-4 py-3">{b.vehicle_name}</td>
                  <td className="px-4 py-3">{b.seats}</td>
                  <td className="px-4 py-3">₹{parseFloat(b.total_amount).toFixed(2)}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 flex gap-2">
                    <button onClick={() => handleViewTicket(b.pnr_number)} className="text-primary text-xs font-medium hover:underline">
                      View Ticket
                    </button>
                    {canCancel(b) && (
                      <button onClick={() => setCancelId(b.id)} className="text-red-600 text-xs font-medium hover:underline">
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        isOpen={!!cancelId}
        title="Cancel Booking"
        message="Are you sure you want to cancel this booking? This action cannot be undone."
        onConfirm={handleCancel}
        onCancel={() => setCancelId(null)}
        confirmText="Yes, Cancel"
        loading={cancelLoading}
      />

      {viewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="font-bold text-lg mb-2">Ticket — {viewBooking.pnr_number}</h3>
            <p className="text-sm text-gray-600 mb-4">
              {viewBooking.source_city} → {viewBooking.destination_city}
            </p>
            <button
              onClick={() => downloadTicketPDF(viewBooking)}
              className="w-full bg-primary text-white py-2 rounded-lg font-medium mb-2"
            >
              Download PDF
            </button>
            <button onClick={() => setViewBooking(null)} className="w-full border py-2 rounded-lg">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;
