import { useState } from 'react';
import api from '../api/axios';
import { Search as SearchIcon, Tag, MapPin, TrendingUp, AlertTriangle, BarChart2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const PriceSearch = () => {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [results, setResults] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [flaggingId, setFlaggingId] = useState(null);
  const [disputeReason, setDisputeReason] = useState('WRONG_PRICE');

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Fetch results
      let url = `/prices/search?q=${query}`;
      if (city) url += `&city=${city}`;
      if (state) url += `&state=${state}`;
      const response = await api.get(url);
      setResults(response.data);

      // Fetch stats
      let aggUrl = `/prices/aggregate?item=${query}`;
      if (city) aggUrl += `&city=${city}`;
      if (state) aggUrl += `&state=${state}`;
      const aggResponse = await api.get(aggUrl);
      setStats(aggResponse.data);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFlag = async (lineItemId) => {
    try {
      await api.post(`/prices/${lineItemId}/flag`, { reason: disputeReason });
      alert('Flag submitted successfully. This item will be re-validated.');
      setFlaggingId(null);
      // Refresh results to reflect potential status change (though search filters for VALIDATED)
      handleSearch({ preventDefault: () => {} });
    } catch (err) {
      alert('Error flagging price: ' + (err.response?.data?.error || err.message));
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
        <div className="space-y-8">
          {stats && stats.count > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Average</p>
                <p className="text-2xl font-bold text-indigo-600">${parseFloat(stats.avg).toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Low</p>
                <p className="text-2xl font-bold text-green-600">${parseFloat(stats.min).toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">High</p>
                <p className="text-2xl font-bold text-red-600">${parseFloat(stats.max).toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Records</p>
                <p className="text-2xl font-bold text-gray-900">{stats.count}</p>
              </div>
              {stats.history && stats.history.length > 1 && (
                <div className="col-span-full h-48 mt-6">
                  <h4 className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4" /> Price Trend
                  </h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats.history}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" fontSize={10} />
                      <YAxis fontSize={10} />
                      <Tooltip />
                      <Line type="monotone" dataKey="avgPrice" stroke="#4f46e5" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((item) => (
              <div key={item.id} className={`bg-white p-6 rounded-xl shadow-sm border ${item.isAnomaly ? 'border-red-200 bg-red-50' : 'border-gray-100'} hover:shadow-md transition relative`}>
                {item.isAnomaly && (
                  <div className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg" title="Price Anomaly Detected">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                )}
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
                <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
                  <span className="text-xs text-gray-400">
                    Verified on {new Date(item.receipt.uploadedAt).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => setFlaggingId(item.id)}
                    className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition"
                  >
                    <AlertTriangle className="w-3 h-3" /> Flag
                  </button>
                </div>

                {flaggingId === item.id && (
                  <div className="absolute inset-0 bg-white bg-opacity-95 flex flex-col items-center justify-center p-6 rounded-xl border border-red-100 z-10">
                    <p className="text-sm font-bold mb-3 text-red-600">Flag this price?</p>
                    <select
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      className="text-xs border rounded p-1 mb-4 w-full"
                    >
                      <option value="WRONG_PRICE">Wrong Price</option>
                      <option value="WRONG_ITEM">Wrong Item</option>
                      <option value="STALE">Price is Stale</option>
                      <option value="OTHER">Other</option>
                    </select>
                    <div className="flex gap-2 w-full">
                      <button
                        onClick={() => handleFlag(item.id)}
                        className="flex-1 bg-red-600 text-white text-xs py-2 rounded font-bold"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setFlaggingId(null)}
                        className="flex-1 bg-gray-100 text-gray-600 text-xs py-2 rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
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
