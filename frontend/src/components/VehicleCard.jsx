import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const VehicleCard = ({ schedule, journeyType }) => {
  const { user } = useAuth();
  const depTime = schedule.departure_datetime?.split(' ')[1]?.slice(0, 5) || schedule.departure_datetime?.split('T')[1]?.slice(0, 5);
  const arrTime = schedule.arrival_datetime?.split(' ')[1]?.slice(0, 5) || schedule.arrival_datetime?.split('T')[1]?.slice(0, 5);
  const typeBadge = schedule.bus_type || schedule.train_type || 'Standard';

  return (
    <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-bold text-lg text-gray-900">{schedule.vehicle_name}</h3>
          <p className="text-sm text-gray-500">{schedule.vehicle_number} {schedule.operator_name && `• ${schedule.operator_name}`}</p>
        </div>
        <span className="bg-blue-100 text-primary text-xs font-semibold px-2 py-1 rounded">{typeBadge}</span>
      </div>
      <div className="grid grid-cols-3 gap-4 text-sm mb-4">
        <div>
          <p className="text-gray-500">Departure</p>
          <p className="font-semibold">{depTime}</p>
        </div>
        <div>
          <p className="text-gray-500">Arrival</p>
          <p className="font-semibold">{arrTime}</p>
        </div>
        <div>
          <p className="text-gray-500">Duration</p>
          <p className="font-semibold">{schedule.duration}</p>
        </div>
      </div>
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-600">
          <span className="text-seatAvailable font-semibold">{schedule.available_seats}</span> / {schedule.total_seats} seats available
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">₹{parseFloat(schedule.price_per_seat).toFixed(0)}</p>
          <p className="text-xs text-gray-500">per seat</p>
        </div>
      </div>
      {user ? (
        <Link
          to={`/seats/${schedule.schedule_id}`}
          className="mt-4 block w-full text-center bg-primary text-white py-2.5 rounded-lg font-semibold hover:bg-blue-800 transition"
        >
          Select Seats
        </Link>
      ) : (
        <Link
          to="/login"
          className="mt-4 block w-full text-center bg-gray-200 text-gray-700 py-2.5 rounded-lg font-semibold hover:bg-gray-300 transition"
        >
          Login to Book
        </Link>
      )}
    </div>
  );
};

export default VehicleCard;
