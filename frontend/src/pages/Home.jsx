import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchForm from '../components/SearchForm';
import api from '../utils/api';

const Home = () => {
  const navigate = useNavigate();
  const [popularRoutes, setPopularRoutes] = useState([]);

  useEffect(() => {
    api.get('/search/popular-routes').then(({ data }) => setPopularRoutes(data.routes || [])).catch(() => {});
  }, []);

  const handlePopularClick = (route) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const date = tomorrow.toISOString().split('T')[0];
    navigate(`/search?type=bus&from=${encodeURIComponent(route.source_city)}&to=${encodeURIComponent(route.destination_city)}&date=${date}`);
  };

  return (
    <div>
      <section className="bg-gradient-to-br from-primary to-blue-900 text-white py-16 md:py-24">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Book Bus & Train Tickets</h1>
          <p className="text-blue-100 text-lg mb-8">Search routes, pick your seat on an interactive map, and travel with confidence</p>
          <SearchForm />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Popular Routes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popularRoutes.map((route) => (
            <button
              key={route.id}
              onClick={() => handlePopularClick(route)}
              className="bg-white rounded-xl shadow-md p-5 text-left hover:shadow-lg hover:border-primary border border-transparent transition"
            >
              <p className="font-bold text-gray-900">{route.source_city}</p>
              <p className="text-primary text-sm my-1">↓ to</p>
              <p className="font-bold text-gray-900">{route.destination_city}</p>
              <p className="text-xs text-gray-500 mt-2">{route.distance_km} km • {route.estimated_duration}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-gray-100 py-16">
        <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-3 gap-8 text-center">
          {[
            { title: 'Visual Seat Map', desc: 'Pick your exact seat with our interactive layout' },
            { title: '5-Min Seat Lock', desc: 'Your seat is reserved while you complete booking' },
            { title: 'Instant PDF Ticket', desc: 'Download your ticket immediately after booking' },
          ].map((f) => (
            <div key={f.title} className="bg-white rounded-xl p-6 shadow">
              <h3 className="font-bold text-primary text-lg mb-2">{f.title}</h3>
              <p className="text-gray-600 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
