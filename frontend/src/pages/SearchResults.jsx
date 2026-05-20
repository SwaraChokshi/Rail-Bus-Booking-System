import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import VehicleCard from '../components/VehicleCard';

const SearchResults = () => {
  const [params] = useSearchParams();
  const type = params.get('type') || 'bus';
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const date = params.get('date') || '';

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [sortBy, setSortBy] = useState('price_low');

  useEffect(() => {
    if (!from || !to || !date) return;
    setLoading(true);
    api
      .get(`/search?type=${type}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`)
      .then(({ data }) => setResults(data.results || []))
      .catch(() => toast.error('Search failed'))
      .finally(() => setLoading(false));
  }, [type, from, to, date]);

  const maxPrice = useMemo(() => {
    if (!results.length) return 5000;
    return Math.max(...results.map((r) => parseFloat(r.price_per_seat))) + 500;
  }, [results]);

  useEffect(() => {
    if (maxPrice) setPriceRange([0, maxPrice]);
  }, [maxPrice]);

  const filtered = useMemo(() => {
    let list = [...results];

    if (timeFilter !== 'all') {
      list = list.filter((r) => {
        const hour = parseInt(r.departure_datetime?.split(' ')[1]?.split(':')[0] || '0', 10);
        if (timeFilter === 'morning') return hour >= 6 && hour < 12;
        if (timeFilter === 'afternoon') return hour >= 12 && hour < 18;
        if (timeFilter === 'night') return hour >= 18 || hour < 6;
        return true;
      });
    }

    if (typeFilter !== 'all') {
      list = list.filter((r) => {
        const badge = (r.bus_type || r.train_type || '').toLowerCase();
        return badge.includes(typeFilter.toLowerCase());
      });
    }

    list = list.filter(
      (r) =>
        parseFloat(r.price_per_seat) >= priceRange[0] &&
        parseFloat(r.price_per_seat) <= priceRange[1]
    );

    if (sortBy === 'price_low') list.sort((a, b) => a.price_per_seat - b.price_per_seat);
    else if (sortBy === 'price_high') list.sort((a, b) => b.price_per_seat - a.price_per_seat);
    else if (sortBy === 'departure')
      list.sort((a, b) => new Date(a.departure_datetime) - new Date(b.departure_datetime));

    return list;
  }, [results, timeFilter, typeFilter, priceRange, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 capitalize">{type} Results</h1>
        <p className="text-gray-600">
          {from} → {to} on {date}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0">
          <div className="bg-white rounded-xl shadow p-5 space-y-5 sticky top-24">
            <div>
              <h3 className="font-semibold mb-2">Departure Time</h3>
              {[
                { v: 'all', l: 'All' },
                { v: 'morning', l: 'Morning (6am-12pm)' },
                { v: 'afternoon', l: 'Afternoon (12pm-6pm)' },
                { v: 'night', l: 'Night (6pm-12am)' },
              ].map((o) => (
                <label key={o.v} className="flex items-center gap-2 text-sm mb-1">
                  <input type="radio" name="time" checked={timeFilter === o.v} onChange={() => setTimeFilter(o.v)} />
                  {o.l}
                </label>
              ))}
            </div>
            <div>
              <h3 className="font-semibold mb-2">Vehicle Type</h3>
              {['all', 'AC', 'Non-AC', 'Sleeper', 'Seater'].map((t) => (
                <label key={t} className="flex items-center gap-2 text-sm mb-1">
                  <input type="radio" name="vtype" checked={typeFilter === t} onChange={() => setTypeFilter(t)} />
                  {t}
                </label>
              ))}
            </div>
            <div>
              <h3 className="font-semibold mb-2">Price Range: ₹{priceRange[0]} - ₹{priceRange[1]}</h3>
              <input
                type="range"
                min="0"
                max={maxPrice}
                value={priceRange[1]}
                onChange={(e) => setPriceRange([0, parseInt(e.target.value, 10)])}
                className="w-full"
              />
            </div>
            <div>
              <h3 className="font-semibold mb-2">Sort By</h3>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm"
              >
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="departure">Departure: Earliest</option>
              </select>
            </div>
          </div>
        </aside>

        <div className="flex-1 space-y-4">
          {loading ? (
            [1, 2, 3].map((i) => <div key={i} className="skeleton h-40 rounded-xl" />)
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-xl shadow p-12 text-center">
              <p className="text-xl font-semibold text-gray-700 mb-2">No results found</p>
              <p className="text-gray-500">Try different dates, cities, or adjust your filters.</p>
            </div>
          ) : (
            filtered.map((schedule) => (
              <VehicleCard key={schedule.schedule_id} schedule={schedule} journeyType={type} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchResults;
