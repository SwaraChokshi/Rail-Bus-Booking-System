import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const ManageVehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchVehicles = () => {
    const q = filter ? `?type=${filter}` : '';
    api.get(`/admin/vehicles${q}`).then(({ data }) => setVehicles(data.vehicles || [])).finally(() => setLoading(false));
  };

  useEffect(() => { fetchVehicles(); }, [filter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this vehicle?')) return;
    try {
      await api.delete(`/admin/vehicles/${id}`);
      toast.success('Vehicle deleted');
      fetchVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manage Vehicles</h1>
        <Link to="/admin/vehicles/add" className="bg-primary text-white px-4 py-2 rounded-lg font-medium">Add Vehicle</Link>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'bus', 'train'].map((t) => (
          <button key={t || 'all'} onClick={() => setFilter(t)}
            className={`px-3 py-1 rounded ${filter === t ? 'bg-primary text-white' : 'bg-gray-200'}`}>
            {t || 'All'}
          </button>
        ))}
      </div>
      {loading ? <div className="skeleton h-40" /> : (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>{['Name', 'Number', 'Type', 'Seats', 'Operator', 'Actions'].map((h) => (
                <th key={h} className="px-4 py-3 text-left">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} className="border-t">
                  <td className="px-4 py-3">{v.vehicle_name}</td>
                  <td className="px-4 py-3">{v.vehicle_number}</td>
                  <td className="px-4 py-3 capitalize">{v.vehicle_type} {v.bus_type || v.train_type}</td>
                  <td className="px-4 py-3">{v.total_seats}</td>
                  <td className="px-4 py-3">{v.operator_name || '-'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleDelete(v.id)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ManageVehicles;
