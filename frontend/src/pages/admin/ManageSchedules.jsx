import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const ManageSchedules = () => {
  const [schedules, setSchedules] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [viewBookings, setViewBookings] = useState(null);
  const [form, setForm] = useState({
    vehicle_id: '', route_id: '', departure_datetime: '', arrival_datetime: '',
    price_per_seat: '', days_of_operation: [], recurring_end_date: '',
  });

  const fetchAll = () => {
    api.get('/admin/schedules').then(({ data }) => setSchedules(data.schedules || []));
    api.get('/admin/vehicles').then(({ data }) => setVehicles(data.vehicles || []));
    api.get('/admin/routes').then(({ data }) => setRoutes(data.routes || []));
  };

  useEffect(() => { fetchAll(); }, []);

  const toggleDay = (day) => {
    const days = form.days_of_operation.includes(day)
      ? form.days_of_operation.filter((d) => d !== day)
      : [...form.days_of_operation, day];
    setForm({ ...form, days_of_operation: days });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/schedules', {
        ...form,
        vehicle_id: parseInt(form.vehicle_id, 10),
        route_id: parseInt(form.route_id, 10),
        price_per_seat: parseFloat(form.price_per_seat),
      });
      toast.success('Schedule created');
      setShowForm(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete schedule?')) return;
    try {
      await api.delete(`/admin/schedules/${id}`);
      toast.success('Deleted');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const viewScheduleBookings = async (id) => {
    const { data } = await api.get(`/admin/schedules/${id}/bookings`);
    setViewBookings(data.bookings);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Manage Schedules</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-primary text-white px-4 py-2 rounded-lg">
          {showForm ? 'Cancel' : 'Add Schedule'}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <select required className="border rounded px-3 py-2" value={form.vehicle_id}
              onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
              <option value="">Select Vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicle_name} ({v.vehicle_type})</option>)}
            </select>
            <select required className="border rounded px-3 py-2" value={form.route_id}
              onChange={(e) => setForm({ ...form, route_id: e.target.value })}>
              <option value="">Select Route</option>
              {routes.map((r) => <option key={r.id} value={r.id}>{r.source_city} to {r.destination_city}</option>)}
            </select>
            <input type="datetime-local" required className="border rounded px-3 py-2" value={form.departure_datetime}
              onChange={(e) => setForm({ ...form, departure_datetime: e.target.value })} />
            <input type="datetime-local" required className="border rounded px-3 py-2" value={form.arrival_datetime}
              onChange={(e) => setForm({ ...form, arrival_datetime: e.target.value })} />
            <input type="number" required placeholder="Price per seat" className="border rounded px-3 py-2" value={form.price_per_seat}
              onChange={(e) => setForm({ ...form, price_per_seat: e.target.value })} />
            <input type="date" placeholder="Recurring end date" className="border rounded px-3 py-2" value={form.recurring_end_date}
              onChange={(e) => setForm({ ...form, recurring_end_date: e.target.value })} />
          </div>
          <div>
            <p className="font-medium mb-2">Days of Operation (for recurring)</p>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d) => (
                <label key={d} className={`px-3 py-1 rounded cursor-pointer ${form.days_of_operation.includes(d) ? 'bg-primary text-white' : 'bg-gray-200'}`}>
                  <input type="checkbox" className="hidden" checked={form.days_of_operation.includes(d)} onChange={() => toggleDay(d)} />
                  {d}
                </label>
              ))}
            </div>
          </div>
          <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg">Save Schedule</button>
        </form>
      )}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>{['Vehicle', 'Route', 'Departure', 'Arrival', 'Price', 'Status', 'Actions'].map((h) => (
              <th key={h} className="px-4 py-3 text-left">{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {schedules.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="px-4 py-3">{s.vehicle_name}</td>
                <td className="px-4 py-3">{s.source_city} to {s.destination_city}</td>
                <td className="px-4 py-3">{s.departure_datetime}</td>
                <td className="px-4 py-3">{s.arrival_datetime}</td>
                <td className="px-4 py-3">Rs.{parseFloat(s.price_per_seat).toFixed(0)}</td>
                <td className="px-4 py-3">{s.status}</td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => viewScheduleBookings(s.id)} className="text-primary hover:underline">Bookings</button>
                  <button onClick={() => handleDelete(s.id)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {viewBookings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-96 overflow-auto">
            <h3 className="font-bold mb-4">Schedule Bookings ({viewBookings.length})</h3>
            {viewBookings.length === 0 ? <p className="text-gray-500">No bookings</p> : viewBookings.map((b) => (
              <p key={b.id} className="text-sm border-b py-2">{b.pnr_number} - {b.full_name} - Rs.{b.total_amount}</p>
            ))}
            <button onClick={() => setViewBookings(null)} className="mt-4 w-full border py-2 rounded">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageSchedules;
