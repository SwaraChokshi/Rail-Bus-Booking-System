import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';
import api from '../../utils/api';
import StatusBadge from '../../components/StatusBadge';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend);

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard/stats').then(({ data: d }) => setData(d)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8"><div className="skeleton h-96 rounded-xl" /></div>;
  if (!data) return <p className="p-8">Failed to load dashboard</p>;

  const { stats, charts, recent_bookings } = data;

  const lineData = {
    labels: charts.bookings_per_day.map((d) => d.date),
    datasets: [{ label: 'Bookings', data: charts.bookings_per_day.map((d) => d.count), borderColor: '#1e40af', tension: 0.3 }],
  };

  const barData = {
    labels: charts.revenue_per_month.map((d) => d.month),
    datasets: [{ label: 'Revenue (₹)', data: charts.revenue_per_month.map((d) => parseFloat(d.revenue)), backgroundColor: '#2563eb' }],
  };

  const pieData = {
    labels: charts.by_vehicle_type.map((d) => d.vehicle_type),
    datasets: [{ data: charts.by_vehicle_type.map((d) => d.count), backgroundColor: ['#1e40af', '#16a34a'] }],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <div className="flex gap-2 flex-wrap">
          <Link to="/admin/vehicles" className="text-sm bg-primary text-white px-3 py-1.5 rounded">Vehicles</Link>
          <Link to="/admin/routes" className="text-sm bg-primary text-white px-3 py-1.5 rounded">Routes</Link>
          <Link to="/admin/schedules" className="text-sm bg-primary text-white px-3 py-1.5 rounded">Schedules</Link>
          <Link to="/admin/bookings" className="text-sm bg-primary text-white px-3 py-1.5 rounded">Bookings</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Buses', value: stats.total_buses },
          { label: 'Total Trains', value: stats.total_trains },
          { label: 'Bookings Today', value: stats.bookings_today },
          { label: 'Revenue This Month', value: `₹${stats.revenue_this_month?.toLocaleString()}` },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-xl shadow p-5">
            <p className="text-sm text-gray-500">{c.label}</p>
            <p className="text-2xl font-bold text-primary mt-1">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow p-4"><h3 className="font-semibold mb-3">Bookings (30 days)</h3><Line data={lineData} /></div>
        <div className="bg-white rounded-xl shadow p-4"><h3 className="font-semibold mb-3">Revenue (6 months)</h3><Bar data={barData} /></div>
        <div className="bg-white rounded-xl shadow p-4 lg:col-span-2 max-w-md"><h3 className="font-semibold mb-3">By Vehicle Type</h3><Pie data={pieData} /></div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <h3 className="font-semibold p-4 border-b">Recent Bookings</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>{['PNR', 'User', 'Route', 'Vehicle', 'Amount', 'Status'].map((h) => (
              <th key={h} className="px-4 py-2 text-left">{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {recent_bookings.map((b) => (
              <tr key={b.pnr_number} className="border-t">
                <td className="px-4 py-2">{b.pnr_number}</td>
                <td className="px-4 py-2">{b.full_name}</td>
                <td className="px-4 py-2">{b.source_city} → {b.destination_city}</td>
                <td className="px-4 py-2">{b.vehicle_name}</td>
                <td className="px-4 py-2">₹{parseFloat(b.total_amount).toFixed(0)}</td>
                <td className="px-4 py-2"><StatusBadge status={b.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;
