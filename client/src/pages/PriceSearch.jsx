import { useState } from 'react';
import api from '../api/axios';
import { Search as SearchIcon, Tag, MapPin, TrendingUp } from 'lucide-react';

const PriceSearch = () => {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let url = `/prices/search?q=${query}`;
      if (city) url += `&city=${city}`;
      if (state) url += `&state=${state}`;
      const response = await api.get(url);
      setResults(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-bold mb-4">Find Fair Prices</h2>
        <p className="text-gray-600">Search thousands of crowdsourced price records from the collective.</p>
        <form onSubmit={handleSearch} className="mt-8 max-w-3xl mx-auto space-y-4">
          <div className="flex">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search for an item (e.g. Milk, iPhone, Coffee)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 text-white px-8 py-3 rounded-r-lg font-semibold hover:bg-indigo-700 transition"
            >
              Search
            </button>
          </div>

          <div className="flex gap-4">
            <div className="flex-1 relative">
              <MapPin className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="City (e.g. Boston)"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm"
              />
            </div>
            <div className="w-32">
              <input
                type="text"
                placeholder="State (NY)"
                maxLength="2"
                value={state}
                onChange={(e) => setState(e.target.value.toUpperCase())}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm"
              />
            </div>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="text-center py-20">Searching the index...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((item) => (
            <div key={item.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-gray-900">{item.itemName}</h3>
                <span className="text-2xl font-extrabold text-indigo-600">${item.price}</span>
              </div>
              <div className="space-y-2 text-sm text-gray-500">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>{item.receipt.location.name} - {item.receipt.location.city}, {item.receipt.location.state}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  <span>{item.receipt.category.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  <span>Confidence: {(item.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-50 text-xs text-gray-400">
                Verified on {new Date(item.receipt.uploadedAt).toLocaleDateString()}
              </div>
            </div>
          ))}
          {results.length === 0 && query && (
            <div className="col-span-full text-center py-10 text-gray-500">
              No price records found for "{query}". Be the first to contribute!
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PriceSearch;
