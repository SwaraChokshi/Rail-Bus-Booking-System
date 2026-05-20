import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-primary text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="text-xl font-bold tracking-tight">
            RailBus Booking
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-blue-200 transition">Home</Link>
            {user ? (
              <>
                {!isAdmin && (
                  <>
                    <Link to="/my-bookings" className="hover:text-blue-200 transition">My Bookings</Link>
                  </>
                )}
                {isAdmin && (
                  <Link to="/admin" className="hover:text-blue-200 transition">Admin Dashboard</Link>
                )}
                <span className="text-blue-200 text-sm hidden sm:inline">Hi, {user.full_name}</span>
                <button
                  onClick={handleLogout}
                  className="bg-white text-primary px-4 py-1.5 rounded-md font-medium hover:bg-blue-50 transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:text-blue-200 transition">Login</Link>
                <Link
                  to="/register"
                  className="bg-white text-primary px-4 py-1.5 rounded-md font-medium hover:bg-blue-50 transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
