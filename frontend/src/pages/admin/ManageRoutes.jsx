import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const ManageRoutes = () => {
  const [routes, setRoutes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ source_city: '', destination_city: '', distance_km: '', estimated_duration: '', stops: [] });
  const [stopInput, setStopInput] = useState({ stop_name: '', stop_order: 1, distance_from_source: 0 });

  const fetchRoutes = () => api.get('/admin/routes').then(({ data }) => setRoutes(data.routes || []));

  useEffect(() => { fetchRoutes(); }, []);

  const addStop = () => {
    if (!stopInput.stop_name) return;
    setForm({ ...form, stops: [...form.stops, { ...stopInput }] });
    setStopInput({ stop_name: '', stop_order: form.stops.length + 2, distance_from_source: 0 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/routes', { ...form, distance_km: parseInt(form.distance_km, 10) || null });
      toast.success('Route created');
      setShowForm(false);
      fetchRoutes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete route?')) return;
    try {
      await api.delete(`/admin/routes/${id}`);
      toast.success('Deleted');
      fetchRoutes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Manage Routes</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-primary text-white px-4 py-2 rounded-lg">
          {showForm ? 'Cancel' : 'Add Route'}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input placeholder="Source city" required className="border rounded px-3 py-2" value={form.source_city}
              onChange={(e) => setForm({ ...form, source_city: e.target.value })} />
            <input placeholder="Destination city" required className="border rounded px-3 py-2" value={form.destination_city}
              onChange={(e) => setForm({ ...form, destination_city: e.target.value })} />
            <input placeholder="Distance (km)" type="number" className="border rounded px-3 py-2" value={form.distance_km}
              onChange={(e) => setForm({ ...form, distance_km: e.target.value })} />
            <input placeholder="Duration e.g. 5h 30m" className="border rounded px-3 py-2" value={form.estimated_duration}
              onChange={(e) => setForm({ ...form, estimated_duration: e.target.value })} />
          </div>
          <div className="border-t pt-4">
            <p className="font-medium mb-2">Add Stops</p>
            <div className="flex gap-2 flex-wrap">
              <input placeholder="Stop name" className="border rounded px-3 py-2 flex-1" value={stopInput.stop_name}
                onChange={(e) => setStopInput({ ...stopInput, stop_name: e.target.value })} />
              <input placeholder="Order" type="number" className="border rounded px-3 py-2 w-20" value={stopInput.stop_order}
                onChange={(e) => setStopInput({ ...stopInput, stop_order: parseInt(e.target.value, 10) })} />
              <button type="button" onClick={addStop} className="bg-gray-200 px-3 py-2 rounded">Add Stop</button>
            </div>
            {form.stops.map((s, i) => (
              <span key={i} className="inline-block bg-blue-100 text-primary px-2 py-1 rounded text-sm mr-2 mt-2">{s.stop_name}</span>
            ))}
          </div>
          <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg">Save Route</button>
        </form>
      )}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>{['Source', 'Destination', 'Distance', 'Duration', 'Stops', 'Actions'].map((h) => (
              <th key={h} className="px-4 py-3 text-left">{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {routes.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-4 py-3">{r.source_city}</td>
                <td className="px-4 py-3">{r.destination_city}</td>
                <td className="px-4 py-3">{r.distance_km} km</td>
                <td className="px-4 py-3">{r.estimated_duration}</td>
                <td className="px-4 py-3">{r.stops?.map((s) => s.stop_name).join(', ') || '-'}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(r.id)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageRoutes;
