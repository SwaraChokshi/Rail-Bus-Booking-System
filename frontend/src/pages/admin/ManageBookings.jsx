import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import StatusBadge from '../../components/StatusBadge';
const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState({ date: '', route: '', status: '', vehicle_type: '' });
  const [cancelId, setCancelId] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchBookings = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
    api.get(`/admin/bookings?${params}`).then(({ data }) => setBookings(data.bookings || []));
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleExport = async () => {
    try {
      const { data } = await api.get('/admin/bookings/export-csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'bookings_export.csv';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    }
  };

  const handleCancel = async () => {
    const cancelReason = reason || window.prompt('Cancellation reason:') || 'Cancelled by admin';
    setLoading(true);
    try {
      await api.put(`/admin/bookings/${cancelId}/cancel`, { reason: cancelReason });
      toast.success('Booking cancelled');
      setCancelId(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manage Bookings</h1>
        <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-lg">Export CSV</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <input type="date" className="border rounded px-3 py-2" placeholder="Date" value={filters.date}
          onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
        <input className="border rounded px-3 py-2" placeholder="Route" value={filters.route}
          onChange={(e) => setFilters({ ...filters, route: e.target.value })} />
        <select className="border rounded px-3 py-2" value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
        <select className="border rounded px-3 py-2" value={filters.vehicle_type}
          onChange={(e) => setFilters({ ...filters, vehicle_type: e.target.value })}>
          <option value="">All Types</option>
          <option value="bus">Bus</option>
          <option value="train">Train</option>
        </select>
        <button onClick={fetchBookings} className="col-span-2 md:col-span-4 bg-primary text-white py-2 rounded-lg">Apply Filters</button>
      </div>
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>{['PNR', 'User', 'Route', 'Date', 'Vehicle', 'Seats', 'Amount', 'Status', 'Actions'].map((h) => (
              <th key={h} className="px-3 py-3 text-left">{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-t">
                <td className="px-3 py-3">{b.pnr_number}</td>
                <td className="px-3 py-3">{b.full_name}</td>
                <td className="px-3 py-3">{b.route}</td>
                <td className="px-3 py-3">{b.departure_datetime?.split(' ')[0]}</td>
                <td className="px-3 py-3">{b.vehicle_name}</td>
                <td className="px-3 py-3">{b.seats}</td>
                <td className="px-3 py-3">Rs.{parseFloat(b.total_amount).toFixed(0)}</td>
                <td className="px-3 py-3"><StatusBadge status={b.status} /></td>
                <td className="px-3 py-3">
                  {b.status === 'confirmed' && (
                    <button onClick={() => setCancelId(b.id)} className="text-red-600 hover:underline">Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cancelId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="font-bold mb-2">Cancel Booking</h3>
            <input className="w-full border rounded px-3 py-2 mb-4" placeholder="Cancellation reason"
              value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setCancelId(null); setReason(''); }} className="px-4 py-2 border rounded">Close</button>
              <button onClick={handleCancel} disabled={loading} className="px-4 py-2 bg-red-600 text-white rounded">
                {loading ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageBookings;
