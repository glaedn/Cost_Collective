import { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  Award, Database, TrendingUp, History, PieChart, Code, Users,
  DollarSign, RefreshCw, Key, Download, Check, Play,
  MapPin, Lock, Trash2, Volume2
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // API Key State
  const [apiKeys, setApiKeys] = useState([]);
  const [devTier, setDevTier] = useState('FREE');
  const [generatingKey, setGeneratingKey] = useState(false);
  const [apiTestEndpoint, setApiTestEndpoint] = useState('/v1/prices/search');
  const [apiTestParam, setApiTestParam] = useState('milk');
  const [apiTestResult, setApiTestResult] = useState(null);
  const [apiTestLoading, setApiTestLoading] = useState(false);

  // Community Leaderboard State
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardCity, setLeaderboardCity] = useState('');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // Local Groups State
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCity, setNewGroupCity] = useState('');
  const [newGroupState, setNewGroupState] = useState('');
  const [selectedGroupFeed, setSelectedGroupFeed] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Price Alerts State
  const [alerts, setAlerts] = useState([]);
  const [newAlertItem, setNewAlertItem] = useState('');
  const [newAlertCity, setNewAlertCity] = useState('');
  const [newAlertPrice, setNewAlertPrice] = useState('');
  const [newAlertCondition, setNewAlertCondition] = useState('ABOVE');
  const [simPriceItem, setSimPriceItem] = useState('Milk');
  const [simPriceCity, setSimPriceCity] = useState('Boston');
  const [simPriceValue, setSimPriceValue] = useState('4.50');
  const [simAlertResult, setSimAlertResult] = useState(null);

  // Revenue Pool Config
  const [monthlyPoolInput, setMonthlyPoolInput] = useState('15000');

  // Notification Toast State
  const [toasts, setToasts] = useState([]);

  const addToast = (msg, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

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
      addToast('Failed to load dashboard summary data', 'error');
    } finally {
      setLoading(false);
    }
  };

  // API portal fetch
  const fetchApiKeys = async () => {
    try {
      const res = await api.get('/api-keys');
      setApiKeys(res.data.apiKeys);
      setDevTier(res.data.tier);
    } catch (err) {
      console.error(err);
    }
  };

  const generateApiKey = async () => {
    setGeneratingKey(true);
    try {
      await api.post('/api-keys', { tier: devTier });
      await fetchApiKeys();
      addToast('New API key generated successfully!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to generate API key', 'error');
    } finally {
      setGeneratingKey(false);
    }
  };

  const revokeApiKey = async (id) => {
    try {
      await api.delete(`/api-keys/${id}`);
      await fetchApiKeys();
      addToast('API key revoked successfully', 'success');
    } catch (err) {
      addToast('Failed to revoke API key', 'error');
    }
  };

  const upgradeDevTier = async (tier) => {
    try {
      await api.post('/api-keys/tier', { tier });
      setDevTier(tier);
      addToast(`Developer level updated to ${tier}!`, 'success');
      await fetchApiKeys();
    } catch (err) {
      addToast('Failed to upgrade tier', 'error');
    }
  };

  const runApiTest = async () => {
    if (apiKeys.length === 0) {
      addToast('Please generate an API key first.', 'error');
      return;
    }
    setApiTestLoading(true);
    setApiTestResult(null);
    try {
      const key = apiKeys[0].key;
      let url = `${apiTestEndpoint}?apiKey=${key}`;
      if (apiTestEndpoint === '/v1/prices/search') {
        url += `&q=${encodeURIComponent(apiTestParam)}`;
      } else if (apiTestEndpoint === '/v1/prices/aggregate') {
        url += `&item=${encodeURIComponent(apiTestParam)}`;
      }
      const res = await api.get(url);
      setApiTestResult(res.data);
    } catch (err) {
      setApiTestResult({ error: err.response?.data?.error || 'Request failed' });
    } finally {
      setApiTestLoading(false);
    }
  };

  // Community Portal fetch
  const fetchLeaderboard = async () => {
    setLeaderboardLoading(true);
    try {
      const res = await api.get(`/community/leaderboard?city=${leaderboardCity}`);
      setLeaderboard(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  const fetchGroups = async () => {
    try {
      const res = await api.get('/community/groups');
      setGroups(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const createGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName || !newGroupCity || !newGroupState) {
      addToast('Please fill in all group fields', 'error');
      return;
    }
    try {
      await api.post('/community/groups', {
        name: newGroupName,
        city: newGroupCity,
        state: newGroupState
      });
      addToast('Local Group created!', 'success');
      setNewGroupName('');
      setNewGroupCity('');
      setNewGroupState('');
      fetchGroups();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to create group', 'error');
    }
  };

  const joinGroup = async (id) => {
    try {
      await api.post(`/community/groups/${id}/join`);
      addToast('Joined local collective group!', 'success');
      fetchGroups();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to join group', 'error');
    }
  };

  const fetchGroupFeed = async (group) => {
    setSelectedGroup(group);
    try {
      const res = await api.get(`/community/groups/${group.id}/feed`);
      setSelectedGroupFeed(res.data.feed);
    } catch (err) {
      addToast('Failed to load group activity feed', 'error');
    }
  };

  // Price Alerts fetch
  const fetchAlerts = async () => {
    try {
      const res = await api.get('/community/alerts');
      setAlerts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const createAlert = async (e) => {
    e.preventDefault();
    if (!newAlertItem || !newAlertCity || !newAlertPrice) {
      addToast('Please fill in alert details', 'error');
      return;
    }
    try {
      await api.post('/community/alerts', {
        itemName: newAlertItem,
        city: newAlertCity,
        threshold: newAlertPrice,
        condition: newAlertCondition
      });
      addToast('Custom price alert created!', 'success');
      setNewAlertItem('');
      setNewAlertCity('');
      setNewAlertPrice('');
      fetchAlerts();
    } catch (err) {
      addToast('Failed to create alert', 'error');
    }
  };

  const toggleAlert = async (id) => {
    try {
      await api.post(`/community/alerts/${id}/toggle`);
      addToast('Alert status toggled', 'success');
      fetchAlerts();
    } catch (err) {
      addToast('Failed to toggle alert', 'error');
    }
  };

  const deleteAlert = async (id) => {
    try {
      await api.delete(`/community/alerts/${id}`);
      addToast('Price alert removed', 'success');
      fetchAlerts();
    } catch (err) {
      addToast('Failed to delete alert', 'error');
    }
  };

  const simulateAlertCheck = async () => {
    try {
      const res = await api.post('/community/alerts/simulate-check', {
        itemName: simPriceItem,
        city: simPriceCity,
        price: simPriceValue
      });
      setSimAlertResult(res.data);
      if (res.data.triggeredCount > 0) {
        addToast(`🔥 Alert Triggered! Simulated price for ${simPriceItem} matched ${res.data.triggeredCount} subscription rule(s).`, 'warning');
        // Register mock push token if none exists, and trigger mock push notification on backend
        await api.post('/community/notifications/register', { token: 'mock_token_' + Date.now() });
        await api.post('/community/notifications/simulate', {
          title: 'Price Threshold Alert',
          body: `Milk in Boston has crossed your threshold at $${simPriceValue}!`
        });
      } else {
        addToast('Price change checked: no active alert criteria met.', 'info');
      }
    } catch (err) {
      addToast('Error during alert check simulation', 'error');
    }
  };

  useEffect(() => {
    fetchDashboard();
    fetchApiKeys();
    fetchLeaderboard();
    fetchGroups();
    fetchAlerts();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <RefreshCw className="w-10 h-10 animate-spin text-indigo-600 mx-auto mb-4" />
          <div className="text-gray-500 font-medium">Loading your impact...</div>
        </div>
      </div>
    );
  }

  // Original overview calculations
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

  // Dividends estimates
  const monthlyPool = parseFloat(monthlyPoolInput) || 0;
  const userDividendShare = (summary.ownershipPercent / 100) * monthlyPool;

  return (
    <div className="max-w-7xl mx-auto px-4">
      {/* Toast System */}
      <div className="fixed top-20 right-6 z-50 flex flex-col gap-3 max-w-sm">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`p-4 rounded-xl shadow-lg border text-sm font-semibold flex items-center gap-3 animate-fade-in ${
              t.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
              t.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
              t.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
              'bg-indigo-50 border-indigo-200 text-indigo-800'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-red-500' : t.type === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'}`}></div>
            <div>{t.msg}</div>
          </div>
        ))}
      </div>

      <header className="mb-8">
        <h2 className="text-3xl font-black text-gray-900 tracking-tight">Collective Stakeholder Center</h2>
        <p className="text-gray-600">Review your ownership weight, developer credentials, and community nodes.</p>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-8 overflow-x-auto gap-2">
        {[
          { id: 'overview', label: 'My Overview', icon: Award },
          { id: 'developer', label: 'Developer Portal', icon: Code },
          { id: 'community', label: 'Community Collective', icon: Users },
          { id: 'revenue', label: 'Dividends & Subscription', icon: DollarSign }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
              <div>
                <div className="text-sm text-gray-500 font-semibold mb-1">Credits Earned</div>
                <div className="text-3xl font-black text-gray-900">{summary.userTotalCredits}</div>
              </div>
              <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
                <Award className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
              <div>
                <div className="text-sm text-gray-500 font-semibold mb-1">Ownership Share</div>
                <div className="text-3xl font-black text-emerald-600">{summary.ownershipPercent.toFixed(4)}%</div>
              </div>
              <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
                <PieChart className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
              <div>
                <div className="text-sm text-gray-500 font-semibold mb-1">Validated Data Points</div>
                <div className="text-3xl font-black text-gray-900">
                  {data.history.filter(c => c.creditType === 'CONTRIBUTION').length}
                </div>
              </div>
              <div className="bg-amber-50 p-3 rounded-xl text-amber-600">
                <Database className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
              <div>
                <div className="text-sm text-gray-500 font-semibold mb-1">Contributor Level</div>
                <div className="text-3xl font-black text-purple-600">{summary.tier}</div>
              </div>
              <div className="bg-purple-50 p-3 rounded-xl text-purple-600">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">Credit Growth</h3>
                <span className="text-sm text-gray-400">Total lifetime credits</span>
              </div>
              <div className="h-64">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="date" hide />
                      <YAxis hide />
                      <Tooltip />
                      <Line type="monotone" dataKey="cumulativeAmount" name="Total Credits" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400">No activity yet. Upload receipts to earn credits!</div>
                )}
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <History className="w-5 h-5 text-gray-400" /> Recent Activity
              </h3>
              <div className="space-y-6 max-h-64 overflow-y-auto">
                {data.history.length > 0 ? (
                  data.history.slice(0, 5).map((log) => (
                    <div key={log.id} className="flex gap-4">
                      <div className={`w-2 h-2 rounded-full mt-2 ${log.creditType === 'CONTRIBUTION' ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                      <div>
                        <div className="text-sm font-bold text-gray-900">
                          {log.creditType === 'CONTRIBUTION' ? 'Receipt Uploaded' : 'Verification Reward'}
                        </div>
                        <div className="text-xs text-gray-500">+{log.amount} credits • {new Date(log.createdAt).toLocaleDateString()}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-gray-400 text-sm">No activity records.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEVELOPER PORTAL TAB */}
      {activeTab === 'developer' && (
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900">API Key Credentials</h3>
                <p className="text-sm text-gray-500 mt-1">Expose the crowdsourced index to your custom apps and services.</p>
              </div>
              <button
                onClick={generateApiKey}
                disabled={generatingKey}
                className="bg-indigo-600 text-white font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition flex items-center gap-2 text-sm disabled:opacity-50"
              >
                <Key className="w-4 h-4" /> {generatingKey ? 'Generating...' : 'Generate New Key'}
              </button>
            </div>

            <div className="space-y-4">
              {apiKeys.length > 0 ? (
                apiKeys.map(key => (
                  <div key={key.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="font-mono text-sm break-all text-indigo-950 bg-indigo-50/50 p-2 rounded border border-indigo-100/30">
                      {key.key}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full">{key.tier} TIER</span>
                      <span className="text-xs text-gray-500 font-medium">Calls: {key.callsCount}</span>
                      <button
                        onClick={() => revokeApiKey(key.id)}
                        className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-full transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-gray-400 border border-dashed border-gray-200 rounded-xl">
                  You do not have any developer API keys yet. Generate one above to access Cost Collective APIs!
                </div>
              )}
            </div>
          </div>

          {/* SWAGGER-LIKE API CLIENT */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Interactive API Console</h3>
              <p className="text-sm text-gray-500 mb-6">Test live requests using your developer key credential credentials.</p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Target Endpoint</label>
                  <select
                    value={apiTestEndpoint}
                    onChange={(e) => setApiTestEndpoint(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="/v1/prices/search">GET /v1/prices/search (Query Item Prices)</option>
                    <option value="/v1/prices/aggregate">GET /v1/prices/aggregate (Statistical aggregation)</option>
                    <option value="/v1/categories">GET /v1/categories (Fixed Taxonomy)</option>
                    <option value="/v1/prices/export">GET /v1/prices/export (Bulk JSON/CSV dataset)</option>
                  </select>
                </div>

                {(apiTestEndpoint === '/v1/prices/search' || apiTestEndpoint === '/v1/prices/aggregate') && (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Search Parameter</label>
                    <input
                      type="text"
                      value={apiTestParam}
                      onChange={(e) => setApiTestParam(e.target.value)}
                      placeholder="e.g. milk"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <button
                  onClick={runApiTest}
                  disabled={apiTestLoading}
                  className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-current" /> {apiTestLoading ? 'Sending Request...' : 'Send API Request'}
                </button>
              </div>
            </div>

            <div className="bg-slate-950 p-6 rounded-2xl text-slate-100 font-mono text-sm h-96 flex flex-col justify-between overflow-hidden shadow-inner">
              <div className="flex justify-between items-center text-xs text-slate-500 border-b border-slate-800 pb-3 mb-3">
                <span>API RESPONSE CONSOLE</span>
                <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-bold">200 OK</span>
              </div>
              <div className="flex-1 overflow-auto text-xs space-y-1">
                {apiTestResult ? (
                  <pre>{JSON.stringify(apiTestResult, null, 2)}</pre>
                ) : (
                  <div className="text-slate-600 flex items-center justify-center h-full">
                    Configure endpoint params and send a test request to inspect JSON payload.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BULK EXPORT SECTION */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Institutional Bulk Dataset Export</h3>
            <p className="text-sm text-gray-500 mb-6">
              Download complete, verified price datasets. Licensed under GPL with attribution requirements. Restricted to PRO and INSTITUTIONAL developer tiers.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-slate-100 rounded-xl bg-slate-50 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">JSON Format export</h4>
                  <p className="text-xs text-gray-400 mt-1">Full category tree with structural coordinates.</p>
                </div>
                {['PRO', 'INSTITUTIONAL'].includes(devTier) ? (
                  <a
                    href={`${import.meta.env.VITE_API_URL}/v1/prices/export?format=json&apiKey=${apiKeys[0]?.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-indigo-600 text-white font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition flex items-center gap-2 text-xs"
                  >
                    <Download className="w-4 h-4" /> Download JSON
                  </a>
                ) : (
                  <div className="text-xs text-red-500 font-bold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Requires PRO/INST
                  </div>
                )}
              </div>

              <div className="p-5 border border-slate-100 rounded-xl bg-slate-50 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">CSV Spreadsheet Export</h4>
                  <p className="text-xs text-gray-400 mt-1">Flat relational table ready for Excel or Python Pandas.</p>
                </div>
                {['PRO', 'INSTITUTIONAL'].includes(devTier) ? (
                  <a
                    href={`${import.meta.env.VITE_API_URL}/v1/prices/export?format=csv&apiKey=${apiKeys[0]?.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-indigo-600 text-white font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition flex items-center gap-2 text-xs"
                  >
                    <Download className="w-4 h-4" /> Download CSV
                  </a>
                ) : (
                  <div className="text-xs text-red-500 font-bold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Requires PRO/INST
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMMUNITY COLLECTIVE TAB */}
      {activeTab === 'community' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* LEADERBOARD */}
            <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-900">Leaderboard</h3>
                <input
                  type="text"
                  placeholder="Filter City"
                  value={leaderboardCity}
                  onChange={(e) => setLeaderboardCity(e.target.value)}
                  className="w-28 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
                />
              </div>

              <button
                onClick={fetchLeaderboard}
                className="w-full mb-4 py-1.5 border border-indigo-200 text-indigo-600 rounded-xl font-bold text-xs hover:bg-indigo-50 transition"
              >
                Refresh Board
              </button>

              <div className="space-y-4 max-h-[450px] overflow-y-auto">
                {leaderboard.length > 0 ? (
                  leaderboard.map(item => (
                    <div key={item.userId} className="flex items-center justify-between border-b border-slate-50 pb-3">
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                          item.rank === 1 ? 'bg-amber-100 text-amber-800' :
                          item.rank === 2 ? 'bg-slate-100 text-slate-800' :
                          item.rank === 3 ? 'bg-orange-100 text-orange-800' :
                          'bg-slate-50 text-slate-400'
                        }`}>{item.rank}</span>
                        <div>
                          <div className="text-sm font-bold text-gray-900">{item.email}</div>
                          <div className="text-xs text-gray-400 font-medium">Reputation: {item.reputationScore.toFixed(1)}</div>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-indigo-600">+{item.totalCredits}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-400 py-6 text-sm">No stakeholders listed.</div>
                )}
              </div>
            </div>

            {/* LOCAL GROUPS AND PRICE FEEDS */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-1">Local Collectives</h3>
              <p className="text-xs text-gray-400 mb-6">Hyperlocal price index nodes. Cooperate to track regional inflation.</p>

              <form onSubmit={createGroup} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <input
                  type="text"
                  placeholder="Collective Name"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={newGroupCity}
                  onChange={(e) => setNewGroupCity(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={newGroupState}
                  onChange={(e) => setNewGroupState(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                />
                <button
                  type="submit"
                  className="bg-slate-900 text-white font-bold p-2.5 rounded-xl hover:bg-slate-800 transition text-xs"
                >
                  Create Group
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3 max-h-[350px] overflow-y-auto">
                  <h4 className="text-xs font-black text-gray-400 tracking-wider uppercase">Active Groups</h4>
                  {groups.length > 0 ? (
                    groups.map(group => (
                      <div
                        key={group.id}
                        onClick={() => fetchGroupFeed(group)}
                        className={`p-3.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                          selectedGroup?.id === group.id ? 'border-indigo-500 bg-indigo-50/20' : 'border-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <h5 className="font-bold text-gray-900 text-sm">{group.name}</h5>
                          <span className="text-xs text-gray-500 flex items-center gap-1 mt-1 font-medium">
                            <MapPin className="w-3 h-3 text-indigo-500" /> {group.city.toUpperCase()}, {group.state}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-500">{group.memberCount} members</span>
                          {!group.isMember ? (
                            <button
                              onClick={(e) => { e.stopPropagation(); joinGroup(group.id); }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg"
                            >
                              Join
                            </button>
                          ) : (
                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg flex items-center gap-0.5">
                              <Check className="w-3 h-3" /> Member
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-gray-400 text-xs">No active groups found.</div>
                  )}
                </div>

                {/* Group Feed */}
                <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-black text-gray-400 tracking-wider uppercase mb-3">Local Index Feed</h4>
                    {selectedGroupFeed ? (
                      <div className="space-y-3 max-h-[280px] overflow-y-auto">
                        {selectedGroupFeed.length > 0 ? (
                          selectedGroupFeed.map(item => (
                            <div key={item.id} className="text-xs border-b border-slate-100 pb-2">
                              <div className="flex justify-between items-start">
                                <span className="font-bold text-slate-900">{item.itemName}</span>
                                <span className="font-extrabold text-indigo-600">${item.price.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-slate-500 mt-1 font-semibold">
                                <span>{item.store} • {item.category}</span>
                                <span className="text-slate-400">by {item.contributor}</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-gray-400 text-xs py-4">No validated items in this city yet.</div>
                        )}
                      </div>
                    ) : (
                      <div className="text-slate-400 text-xs py-6 text-center">
                        Select an active group on the left to inspect its live localized index feed.
                      </div>
                    )}
                  </div>
                  {selectedGroup && (
                    <div className="border-t border-slate-100 pt-3 mt-3 text-[11px] text-gray-400 font-semibold">
                      Currently viewing collective nodes for {selectedGroup.name}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* CUSTOM PRICE ALERTS & SIMULATION TRIGGER */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Custom Price Alerts */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-1">Custom Price Alerts</h3>
              <p className="text-xs text-gray-400 mb-4">Subscribe to item threshold limits. Receive push triggers when prices spike/dip.</p>

              <form onSubmit={createAlert} className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
                <input
                  type="text"
                  placeholder="Item Name"
                  value={newAlertItem}
                  onChange={(e) => setNewAlertItem(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={newAlertCity}
                  onChange={(e) => setNewAlertCity(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price"
                  value={newAlertPrice}
                  onChange={(e) => setNewAlertPrice(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold"
                />
                <select
                  value={newAlertCondition}
                  onChange={(e) => setNewAlertCondition(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-bold text-indigo-600 focus:outline-none"
                >
                  <option value="ABOVE">ABOVE</option>
                  <option value="BELOW">BELOW</option>
                </select>
                <button
                  type="submit"
                  className="md:col-span-4 bg-indigo-600 text-white font-bold p-2.5 rounded-xl hover:bg-indigo-700 transition text-xs"
                >
                  Add Price Alert Rule
                </button>
              </form>

              <div className="space-y-3 max-h-[220px] overflow-y-auto">
                {alerts.length > 0 ? (
                  alerts.map(alert => (
                    <div key={alert.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-extrabold text-slate-800">{alert.itemName}</span> in <span className="font-bold text-slate-500">{alert.city.toUpperCase()}</span>
                        <div className="text-slate-400 mt-1 font-semibold">
                          Condition: Trigger when price goes <span className="font-extrabold text-indigo-600">{alert.condition}</span> ${alert.threshold.toFixed(2)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleAlert(alert.id)}
                          className={`px-2.5 py-1 rounded-lg font-black ${alert.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                        >
                          {alert.isActive ? 'Active' : 'Paused'}
                        </button>
                        <button
                          onClick={() => deleteAlert(alert.id)}
                          className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded-full transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-gray-400 text-center py-4 text-xs font-semibold">No alerts registered.</div>
                )}
              </div>
            </div>

            {/* Price alerts simulator */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Local Price Simulator</h3>
                <p className="text-xs text-gray-400 mb-4">Simulate receipt uploads and market price changes to check rule triggers.</p>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Item</label>
                    <input
                      type="text"
                      value={simPriceItem}
                      onChange={(e) => setSimPriceItem(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">City</label>
                    <input
                      type="text"
                      value={simPriceCity}
                      onChange={(e) => setSimPriceCity(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={simPriceValue}
                      onChange={(e) => setSimPriceValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                <button
                  onClick={simulateAlertCheck}
                  className="w-full bg-slate-900 text-white font-bold p-2.5 rounded-xl hover:bg-slate-800 transition text-xs flex items-center justify-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Run Rule Checker Simulation
                </button>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mt-4 text-xs font-mono h-32 overflow-y-auto">
                {simAlertResult ? (
                  <div>
                    <div className="font-bold text-slate-800 border-b border-slate-200 pb-1 mb-1">Trigger Result:</div>
                    <div>Rules checked: {simAlertResult.checkedCount}</div>
                    <div className="text-amber-600 font-extrabold">Triggered alerts: {simAlertResult.triggeredCount}</div>
                    {simAlertResult.triggeredAlerts.map((ta, i) => (
                      <div key={i} className="text-[10px] text-slate-600 mt-1">
                        Rule #{ta.alertId}: {ta.itemName} threshold {ta.condition} ${ta.threshold} matched at ${ta.triggeredPrice}!
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-gray-400 text-center py-6">Simulation results will output here.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REVENUE SHARE & SUBSCRIPTIONS TAB */}
      {activeTab === 'revenue' && (
        <div className="space-y-8">
          {/* Subscription tiers */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-xl font-bold text-gray-900 mb-1">Cooperative Pricing & Developer Tier</h3>
            <p className="text-sm text-gray-500 mb-8">Access the decentralized network or subscribe to help fund continuous development.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  id: 'FREE',
                  name: 'Free Access Tier',
                  price: '$0',
                  desc: 'Ideal for casual index searches and minor API integrations.',
                  features: ['Public search UI', '100 API calls / day limit', 'Community group memberships']
                },
                {
                  id: 'PRO',
                  name: 'Pro Premium Member',
                  price: '$9/mo',
                  desc: 'Best for power consumers and analytical research platforms.',
                  features: ['Real-time price thresholds & alerts', 'Advanced statistical aggregations', '10k API calls / day limit', 'Full CSV/JSON bulk data downloads']
                },
                {
                  id: 'INSTITUTIONAL',
                  name: 'Institutional Licensing',
                  price: 'Custom',
                  desc: 'Comprehensive licensing for enterprise, NGOs, and policy associations.',
                  features: ['Unlimited API calling rate limits', 'Dedicated bandwidth pipeline', 'Advanced custom taxonomies', 'Cooperative governance rights']
                }
              ].map(tier => (
                <div
                  key={tier.id}
                  className={`p-6 rounded-2xl border flex flex-col justify-between transition ${
                    devTier === tier.id ? 'border-indigo-600 bg-indigo-50/10 shadow-md' : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="font-extrabold text-gray-900 text-base">{tier.name}</h4>
                      {devTier === tier.id && (
                        <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-black text-gray-900 mb-2">{tier.price}</div>
                    <p className="text-xs text-gray-500 font-medium mb-6 leading-relaxed">{tier.desc}</p>
                    <ul className="space-y-2 mb-8">
                      {tier.features.map((f, i) => (
                        <li key={i} className="text-xs text-slate-700 flex items-center gap-1.5 font-semibold">
                          <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => upgradeDevTier(tier.id)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs transition ${
                      devTier === tier.id
                        ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {devTier === tier.id ? 'Currently Subscribed' : 'Upgrade to ' + tier.id}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue share calculator */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">Financial Dividend Calculator</h3>
              <p className="text-sm text-gray-500 mb-6">
                Cost Collective operates under a contribution-owned cooperative framework. A fraction of subscription revenue is redistributed back into the contributor reward pool according to live stakeholder ownership percent weights.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Projected Total Monthly Platform Revenue ($)</label>
                  <input
                    type="number"
                    value={monthlyPoolInput}
                    onChange={(e) => setMonthlyPoolInput(e.target.value)}
                    placeholder="e.g. 15000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs text-emerald-800 font-bold uppercase tracking-wide">Redistributed Contributor Reward Pool (40%)</span>
                    <div className="text-2xl font-black text-emerald-900 mt-1">${(monthlyPool * 0.4).toFixed(2)}</div>
                  </div>
                  <div className="text-emerald-600 bg-emerald-100 p-2 rounded-xl">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100 flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-gray-900 text-sm mb-4">Your Projected Cooperative Share</h4>
                <div className="space-y-3.5">
                  <div className="flex justify-between text-xs font-semibold text-gray-500 border-b border-slate-200 pb-2">
                    <span>Stakeholder Account</span>
                    <span className="text-gray-900 font-bold">{apiKeys[0]?.user?.email || 'Your account'}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold text-gray-500 border-b border-slate-200 pb-2">
                    <span>Ownership Share Weight</span>
                    <span className="text-emerald-600 font-extrabold">{summary.ownershipPercent.toFixed(4)}%</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold text-gray-500 border-b border-slate-200 pb-2">
                    <span>Your Contribution Level</span>
                    <span className="text-purple-600 font-extrabold">{summary.tier}</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-200 mt-6 flex justify-between items-end">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider font-extrabold block">Your Estimated Monthly Dividend Payoff</span>
                  <span className="text-3xl font-black text-indigo-600">${(userDividendShare * 0.4).toFixed(4)}</span>
                </div>
                <div className="text-xs text-slate-400 font-bold text-right leading-relaxed max-w-[200px]">
                  Estimated payouts are calculated automatically based on database state.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
