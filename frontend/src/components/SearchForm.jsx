import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const SearchForm = () => {
  const navigate = useNavigate();
  const [journeyType, setJourneyType] = useState('bus');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState('');
  const [cities, setCities] = useState([]);
  const [showFromSuggestions, setShowFromSuggestions] = useState(false);
  const [showToSuggestions, setShowToSuggestions] = useState(false);

  useEffect(() => {
    api.get('/search/cities').then(({ data }) => setCities(data.cities || [])).catch(() => {});
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(tomorrow.toISOString().split('T')[0]);
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const filterCities = (q) =>
    cities.filter((c) => c.toLowerCase().includes(q.toLowerCase())).slice(0, 8);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!from || !to || !date) return;
    navigate(`/search?type=${journeyType}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`);
  };

  return (
    <form onSubmit={handleSearch} className="bg-white rounded-xl shadow-xl p-6 md:p-8">
      <div className="flex gap-2 mb-6">
        {['bus', 'train'].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setJourneyType(type)}
            className={`flex-1 py-2.5 rounded-lg font-semibold capitalize transition ${
              journeyType === type
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
          <input
            type="text"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setShowFromSuggestions(true); }}
            onFocus={() => setShowFromSuggestions(true)}
            onBlur={() => setTimeout(() => setShowFromSuggestions(false), 200)}
            placeholder="Source city"
            className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary focus:border-transparent"
            required
          />
          {showFromSuggestions && from && filterCities(from).length > 0 && (
            <ul className="absolute z-10 w-full bg-white border rounded-lg shadow-lg mt-1 max-h-40 overflow-auto">
              {filterCities(from).map((c) => (
                <li
                  key={c}
                  onMouseDown={() => { setFrom(c); setShowFromSuggestions(false); }}
                  className="px-4 py-2 text-gray-900 hover:bg-blue-50 cursor-pointer"
                >
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
          <input
            type="text"
            value={to}
            onChange={(e) => { setTo(e.target.value); setShowToSuggestions(true); }}
            onFocus={() => setShowToSuggestions(true)}
            onBlur={() => setTimeout(() => setShowToSuggestions(false), 200)}
            placeholder="Destination city"
            className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary focus:border-transparent"
            required
          />
          {showToSuggestions && to && filterCities(to).length > 0 && (
            <ul className="absolute z-10 w-full bg-white border rounded-lg shadow-lg mt-1 max-h-40 overflow-auto">
              {filterCities(to).map((c) => (
                <li
                  key={c}
                  onMouseDown={() => { setTo(c); setShowToSuggestions(false); }}
                  className="px-4 py-2 text-gray-900 hover:bg-blue-50 cursor-pointer"
                >
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary focus:border-transparent"
            required
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full bg-primary text-white py-2.5 rounded-lg font-semibold hover:bg-blue-800 transition"
          >
            Search
          </button>
        </div>
      </div>
    </form>
  );
};

export default SearchForm;
