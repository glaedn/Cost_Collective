import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Award, Database, TrendingUp, History, PieChart } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const [creditsRes, summaryRes] = await Promise.all([
        api.get('/credits/user'),
        api.get('/credits/summary')
      ]);
      setData(creditsRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <div>Loading dashboard...</div>;

  // Process history for cumulative growth
  const sortedHistory = [...data.history].reverse();
  let cumulative = 0;
  const chartData = sortedHistory.map(item => {
    cumulative += parseFloat(item.amount);
    return {
      ...item,
      cumulativeAmount: cumulative,
      date: new Date(item.createdAt).toLocaleDateString()
    };
  });

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-10">
        <h2 className="text-3xl font-bold text-gray-900">Your Collective Impact</h2>
        <p className="text-gray-600">Track your contributions and ownership share.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="bg-indigo-50 w-12 h-12 rounded-xl flex items-center justify-center text-indigo-600 mb-4">
            <Award className="w-6 h-6" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{summary.userTotalCredits}</div>
          <div className="text-sm text-gray-500 font-medium">Credits Earned</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="bg-emerald-50 w-12 h-12 rounded-xl flex items-center justify-center text-emerald-600 mb-4">
            <PieChart className="w-6 h-6" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{summary.ownershipPercent.toFixed(2)}%</div>
          <div className="text-sm text-gray-500 font-medium">Ownership Share</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="bg-amber-50 w-12 h-12 rounded-xl flex items-center justify-center text-amber-600 mb-4">
            <Database className="w-6 h-6" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{data.history.filter(c => c.creditType === 'CONTRIBUTION').length}</div>
          <div className="text-sm text-gray-500 font-medium">Data Points Added</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="bg-purple-50 w-12 h-12 rounded-xl flex items-center justify-center text-purple-600 mb-4">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{summary.tier}</div>
          <div className="text-sm text-gray-500 font-medium">Contributor Level</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-900">Credit Growth</h3>
            <span className="text-sm text-gray-400">Total lifetime credits</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Tooltip />
                <Line type="monotone" dataKey="cumulativeAmount" name="Total Credits" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <History className="w-5 h-5 text-gray-400" /> Recent Activity
          </h3>
          <div className="space-y-6">
            {data.history.slice(0, 5).map((log) => (
              <div key={log.id} className="flex gap-4">
                <div className={`w-2 h-2 rounded-full mt-2 ${log.creditType === 'CONTRIBUTION' ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                <div>
                  <div className="text-sm font-bold text-gray-900">
                    {log.creditType === 'CONTRIBUTION' ? 'Receipt Uploaded' : 'Verification Reward'}
                  </div>
                  <div className="text-xs text-gray-500">+{log.amount} credits • {new Date(log.createdAt).toLocaleDateString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
