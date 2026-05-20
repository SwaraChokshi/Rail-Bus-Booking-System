import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const AddVehicle = () => {
  const navigate = useNavigate();
  const [vehicleType, setVehicleType] = useState('bus');
  const [loading, setLoading] = useState(false);
  const [busForm, setBusForm] = useState({
    vehicle_name: '', vehicle_number: '', operator_name: '', bus_type: 'AC Seater',
    total_seats: 40, amenities: { wifi: false, charging: false, blanket: false, water: false, snacks: false },
  });
  const [trainForm, setTrainForm] = useState({
    vehicle_name: '', vehicle_number: '', train_type: 'Express', num_coaches: 3,
    seats_per_coach: 72, train_classes: { Sleeper: true, '3AC': true, '2AC': false, '1AC': false },
  });

  const handleBusSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/admin/vehicles', { ...busForm, vehicle_type: 'bus' });
      toast.success('Bus added');
      navigate('/admin/vehicles');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTrainSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/admin/vehicles', { ...trainForm, vehicle_type: 'train', amenities: trainForm.train_classes });
      toast.success('Train added');
      navigate('/admin/vehicles');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Add Vehicle</h1>
      <div className="flex gap-2 mb-6">
        {['bus', 'train'].map((t) => (
          <button key={t} onClick={() => setVehicleType(t)}
            className={`flex-1 py-2 rounded-lg font-medium capitalize ${vehicleType === t ? 'bg-primary text-white' : 'bg-gray-200'}`}>
            {t}
          </button>
        ))}
      </div>

      {vehicleType === 'bus' ? (
        <form onSubmit={handleBusSubmit} className="bg-white rounded-xl shadow p-6 space-y-4">
          {['vehicle_name', 'vehicle_number', 'operator_name'].map((f) => (
            <div key={f}>
              <label className="block text-sm font-medium mb-1 capitalize">{f.replace('_', ' ')}</label>
              <input required className="w-full bg-white text-gray-900 border rounded px-3 py-2"
                value={busForm[f]} onChange={(e) => setBusForm({ ...busForm, [f]: e.target.value })} />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1">Bus Type</label>
            <select className="w-full bg-white text-gray-900 border rounded px-3 py-2" value={busForm.bus_type}
              onChange={(e) => setBusForm({ ...busForm, bus_type: e.target.value })}>
              {['AC Seater', 'Non-AC Seater', 'AC Sleeper', 'Non-AC Sleeper', 'Volvo AC Seater'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Total Seats</label>
            <input type="number" required min="10" max="60" className="w-full bg-white text-gray-900 border rounded px-3 py-2"
              value={busForm.total_seats} onChange={(e) => setBusForm({ ...busForm, total_seats: parseInt(e.target.value, 10) })} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Amenities</label>
            {Object.keys(busForm.amenities).map((key) => (
              <label key={key} className="flex items-center gap-2 text-sm mb-1 capitalize">
                <input type="checkbox" checked={busForm.amenities[key]}
                  onChange={(e) => setBusForm({ ...busForm, amenities: { ...busForm.amenities, [key]: e.target.checked } })} />
                {key}
              </label>
            ))}
          </div>
          <button type="submit" disabled={loading} className="w-full bg-primary text-white py-2.5 rounded-lg font-semibold">
            {loading ? 'Saving...' : 'Add Bus'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleTrainSubmit} className="bg-white rounded-xl shadow p-6 space-y-4">
          {['vehicle_name', 'vehicle_number'].map((f) => (
            <div key={f}>
              <label className="block text-sm font-medium mb-1 capitalize">{f.replace('_', ' ')}</label>
              <input required className="w-full bg-white text-gray-900 border rounded px-3 py-2"
                value={trainForm[f]} onChange={(e) => setTrainForm({ ...trainForm, [f]: e.target.value })} />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1">Train Type</label>
            <select className="w-full bg-white text-gray-900 border rounded px-3 py-2" value={trainForm.train_type}
              onChange={(e) => setTrainForm({ ...trainForm, train_type: e.target.value })}>
              {['Express', 'Superfast', 'InterCity', 'Rajdhani', 'Shatabdi'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Coaches</label>
              <input type="number" min="1" max="20" className="w-full bg-white text-gray-900 border rounded px-3 py-2"
                value={trainForm.num_coaches} onChange={(e) => setTrainForm({ ...trainForm, num_coaches: parseInt(e.target.value, 10) })} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Seats per Coach</label>
              <input type="number" min="20" max="100" className="w-full bg-white text-gray-900 border rounded px-3 py-2"
                value={trainForm.seats_per_coach} onChange={(e) => setTrainForm({ ...trainForm, seats_per_coach: parseInt(e.target.value, 10) })} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Classes</label>
            {Object.keys(trainForm.train_classes).map((key) => (
              <label key={key} className="flex items-center gap-2 text-sm mb-1">
                <input type="checkbox" checked={trainForm.train_classes[key]}
                  onChange={(e) => setTrainForm({ ...trainForm, train_classes: { ...trainForm.train_classes, [key]: e.target.checked } })} />
                {key}
              </label>
            ))}
          </div>
          <button type="submit" disabled={loading} className="w-full bg-primary text-white py-2.5 rounded-lg font-semibold">
            {loading ? 'Saving...' : 'Add Train'}
          </button>
        </form>
      )}
    </div>
  );
};

export default AddVehicle;
