import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { AlertOctagon, TrendingUp, Users, DollarSign, Activity, Settings2 } from 'lucide-react';
import axios from 'axios';

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Simulation controls
  const [simEvent, setSimEvent] = useState('AQI');
  const [simValue, setSimValue] = useState(350);
  const [simLoc, setSimLoc] = useState('Mumbai');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState('');

  const fetchStats = async () => {
    try {
      const res = await axios.get('http://localhost:5001/api/admin/stats');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const triggerSimulation = async () => {
    setSimLoading(true);
    setSimResult('');
    try {
      const res = await axios.post('http://localhost:5001/api/simulation/trigger-event', {
        eventType: simEvent,
        value: Number(simValue),
        location: simLoc
      });
      setSimResult(`Triggered! ${res.data.claimsCreated} payouts processed. ${res.data.fraudFlags} flagged.`);
      fetchStats();
    } catch (err) {
       console.error(err);
       setSimResult('Error triggering event.');
    }
    setSimLoading(false);
  };

  if (loading || !stats) return <div className="text-center mt-20">Loading Admin...</div>;

  const { stats: mainStats, recentClaims, fraudAlerts } = stats;

  const chartData = [
    { name: 'Premiums Collected', value: mainStats.totalPremium },
    { name: 'Payouts Disbursed', value: mainStats.totalPayout }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Admin Headquarters</h1>
        <div className="bg-primary-500/20 text-primary-400 px-4 py-2 rounded-xl font-bold flex items-center gap-2 border border-primary-500/30">
          <Activity className="h-5 w-5" /> Live Monitoring
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Workers', val: mainStats.totalWorkers, icon: Users, color: 'text-blue-400' },
          { label: 'High-Risk Zones', val: 'Mumbai, Delhi', icon: AlertOctagon, color: 'text-orange-400' },
          { label: 'Active Policies', val: mainStats.totalPolicies, icon: Activity, color: 'text-green-400' },
          { label: 'Total Payouts', val: `₹${mainStats.totalPayout}`, icon: DollarSign, color: 'text-yellow-400' },
          { label: 'Loss Ratio', val: `${mainStats.lossRatio}%`, icon: TrendingUp, color: mainStats.lossRatio > 80 ? 'text-red-400' : 'text-primary-400' },
        ].map((stat, i) => (
          <div key={i} className="glass-card p-6 rounded-3xl flex items-center gap-4">
             <div className={`p-3 rounded-xl bg-surfaceHighlight ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
             </div>
             <div>
               <div className="text-gray-400 text-sm">{stat.label}</div>
               <div className="text-2xl font-bold">{stat.val}</div>
             </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Analytics Chart */}
        <div className="glass-card p-6 rounded-3xl lg:col-span-2">
          <h2 className="text-lg font-bold mb-6">Financial Overview</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#a1a1aa" />
                <YAxis stroke="#a1a1aa" />
                <Tooltip cursor={{fill: '#27272a'}} contentStyle={{backgroundColor: '#18181b', borderColor: '#3f3f46', borderRadius: '12px'}} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mock Simulator */}
        <div className="glass-card p-6 rounded-3xl border border-primary-500/20 bg-gradient-to-b from-surface/50 to-primary-900/10">
          <div className="flex items-center gap-2 mb-6">
            <Settings2 className="h-5 w-5 text-primary-400" />
            <h2 className="text-lg font-bold">Event Simulator</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Event Type</label>
              <select value={simEvent} onChange={e => setSimEvent(e.target.value)} className="glass-input w-full py-2">
                <option>AQI</option>
                <option>Rainfall</option>
                <option>Temperature</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Value (Threshold)</label>
              <input type="number" value={simValue} onChange={e => setSimValue(e.target.value)} className="glass-input w-full py-2" />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Target Location (City)</label>
              <input type="text" value={simLoc} onChange={e => setSimLoc(e.target.value)} className="glass-input w-full py-2" />
            </div>
            <button onClick={triggerSimulation} disabled={simLoading} className="w-full btn-primary py-2 mt-2">
              {simLoading ? 'Triggering...' : 'Force Trigger Event'}
            </button>
            {simResult && <div className="text-sm text-green-400 font-bold mt-2 text-center">{simResult}</div>}
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fraud Alerts */}
        <div className="glass-card p-6 rounded-3xl">
           <h2 className="text-lg font-bold flex items-center gap-2 mb-4 text-orange-400">
             <AlertOctagon className="h-5 w-5" /> Fraud & Anomaly Flags
           </h2>
           {fraudAlerts.length === 0 ? <p className="text-gray-400">No recent flags.</p> : (
             <div className="space-y-3">
               {fraudAlerts.map(alert => (
                 <div key={alert._id} className="bg-surfaceHighlight p-3 rounded-xl border border-red-500/20">
                   <div className="flex justify-between items-center mb-1">
                     <span className="font-bold text-red-400">{alert.worker?.name}</span>
                     <span className="text-xs text-gray-500">{new Date(alert.createdAt).toLocaleTimeString()}</span>
                   </div>
                   <p className="text-sm text-gray-300">{alert.fraudReason}</p>
                 </div>
               ))}
             </div>
           )}
        </div>

        {/* Live Stream */}
        <div className="glass-card p-6 rounded-3xl">
           <h2 className="text-lg font-bold mb-4">Recent Processed Claims</h2>
           {recentClaims.filter(c => !c.isFraudFlagged).length === 0 ? <p className="text-gray-400">No recent payouts.</p> : (
             <div className="space-y-3">
               {recentClaims.filter(c => !c.isFraudFlagged).map(claim => (
                 <div key={claim._id} className="bg-surfaceHighlight p-3 rounded-xl flex justify-between items-center">
                   <div>
                     <div className="font-bold">{claim.worker?.name}</div>
                     <div className="text-xs text-gray-400">{claim.triggerEvent} ({claim.triggerValue}) • {claim.worker?.location}</div>
                   </div>
                   <div className="text-green-400 font-bold">₹{claim.payoutAmount}</div>
                 </div>
               ))}
             </div>
           )}
        </div>
      </div>

    </div>
  );
}
