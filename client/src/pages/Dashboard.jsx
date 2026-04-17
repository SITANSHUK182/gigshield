import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CloudRain, Wind, Thermometer, Shield as ShieldIcon, AlertCircle, Zap, Brain, TrendingUp, Info, RefreshCw, Activity, AlertOctagon } from 'lucide-react';
import axios from 'axios';

export default function Dashboard() {
  const { workerId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [simulating, setSimulating] = useState(false);
  const [flashAlert, setFlashAlert] = useState(null);
  
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [secAgo, setSecAgo] = useState(0);

  const fetchData = async () => {
    try {
      const res = await axios.get(`/api/dashboard/${workerId}`);
      if (res.data.success) {
        setData(res.data);
        setLastUpdate(Date.now());
        setSecAgo(0);

        // Auto trigger detection from OpenWeather API integration
        if (res.data.autoClaimTriggered && res.data.autoClaimData) {
           setFlashAlert({
             type: res.data.autoClaimData.triggerEvent,
             amount: res.data.autoClaimData.payoutAmount,
             isFraud: res.data.autoClaimData.isFraudFlagged
           });
           setTimeout(() => setFlashAlert(null), 5000);
        }
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const intervalId = setInterval(fetchData, 60000); // 60s
    return () => clearInterval(intervalId);
  }, [workerId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecAgo(Math.floor((Date.now() - lastUpdate) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [lastUpdate]);

  const simulateDisaster = async () => {
    setSimulating(true);
    try {
      const types = ['AQI', 'Rainfall', 'Temperature'];
      const type = types[Math.floor(Math.random() * types.length)];
      
      const res = await axios.post('/api/simulation/simulate-worker', {
        workerId,
        type
      });

      if (res.data.success) {
        setFlashAlert({
          type,
          amount: res.data.claim?.payoutAmount,
          isFraud: res.data.claim?.isFraudFlagged
        });
        
        fetchData();
        setTimeout(() => setFlashAlert(null), 5000);
      } else {
        alert(res.data.message);
      }
    } catch (err) {
      console.error(err);
    }
    setSimulating(false);
  };

  if (loading && !data) return <div className="text-center mt-20"><RefreshCw className="animate-spin w-12 h-12 text-primary-500 mx-auto mb-4"/> <p>Connecting to OpenWeather...</p></div>;
  if (!data || !data.worker) return <div className="text-center mt-20 text-red-400">Worker not found</div>;

  const { worker, liveEnvironment, claims, nextWeekPrediction, dynamicPremium } = data;
  const policy = worker.activeCoverage;

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (liveEnvironment.riskScore / 100) * circumference;
  
  const isAqiTriggered = liveEnvironment.aqi > 300;
  const isRainTriggered = liveEnvironment.rainfall > 50;
  const isTempTriggered = liveEnvironment.temperature > 45;

  return (
    <div className="space-y-6 relative">
      
      <AnimatePresence>
        {flashAlert && !flashAlert.isFraud && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: -20, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-green-500/90 text-white p-6 rounded-3xl shadow-[0_0_50px_rgba(34,197,94,0.6)] backdrop-blur-xl border border-green-400 w-[90%] max-w-md text-center"
          >
            <Zap className="h-12 w-12 mx-auto mb-2 animate-bounce" />
            <h2 className="text-2xl font-black mb-1">TRIGGER ACTIVATED</h2>
            <div className="bg-black/20 rounded-xl p-3 inline-block font-bold text-lg drop-shadow-md">
              ⚡ Auto Claim Processed → ₹{flashAlert.amount} Credited
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Worker Dashboard</h1>
          <div className="text-gray-400 flex items-center gap-2"><MapPinIcon className="h-4 w-4"/> {worker.location}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 bg-surfaceHighlight px-3 py-1.5 rounded-full border border-white/5">
            {liveEnvironment.source === 'fallback' || liveEnvironment.source === 'cache' ? (
              <span className="flex items-center gap-2 text-yellow-400 text-xs font-bold px-1"><AlertCircle className="h-3 w-3"/> FALLBACK MODE</span>
            ) : liveEnvironment.source === 'simulated' ? (
              <span className="flex items-center gap-2 text-orange-400 text-xs font-bold px-1"><Zap className="h-3 w-3 animate-pulse"/> SIMULATION ACTIVE</span>
            ) : (
              <span className="flex items-center gap-2 text-green-400 text-xs font-bold px-1"><span className="h-2 w-2 bg-green-500 rounded-full animate-pulse"/> LIVE OPENWEATHER</span>
            )}
          </div>
          <div className="text-xs text-gray-500 font-mono">
            Last updated: {secAgo} sec ago
          </div>
          {liveEnvironment.source === 'fallback' || liveEnvironment.source === 'cache' && (
             <div className="text-[10px] text-yellow-500/70 border border-yellow-500/20 px-2 rounded-full mb-1">Using last known data (API Key likely missing)</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="glass-card p-6 rounded-3xl lg:col-span-2 flex flex-col justify-between overflow-hidden relative">
           <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl pointer-events-none"></div>
           
           <div className="mb-6">
              <h2 className="text-gray-400 text-sm font-medium mb-1">Active Protection Plan</h2>
              <div className="text-2xl font-bold text-white flex items-center gap-2">
                <ShieldIcon className="h-6 w-6 text-primary-400" /> {policy ? policy.planTier : 'None'}
              </div>
           </div>

           {policy ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-surfaceHighlight p-4 rounded-xl border border-white/5 relative overflow-hidden">
                  <div className="absolute left-0 bottom-0 top-0 w-1 bg-yellow-400"></div>
                  <div className="text-gray-400 text-xs mb-1">Current Premium</div>
                  <div className="font-bold text-xl">₹{dynamicPremium.premiumCalculated}</div>
                </div>
                <div className="bg-surfaceHighlight p-4 rounded-xl border border-white/5 relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 top-0 w-1 bg-green-500"></div>
                  <div className="text-gray-400 text-xs mb-1">Estimated Max Limit</div>
                  <div className="font-bold text-xl text-green-400">₹{policy.coverageAmount}</div>
                </div>

                <div className="bg-primary-900/40 p-4 rounded-xl border border-primary-500/30 col-span-2">
                  <div className="flex items-center gap-2 text-primary-400 text-xs font-bold mb-2">
                    <Brain className="h-4 w-4" /> DYNAMIC AI EXPLANATION
                  </div>
                  <div className="text-sm font-mono text-gray-300">
                     {dynamicPremium.explanation}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surfaceHighlight p-4 rounded-xl text-center text-gray-400">You have no active coverage.</div>
            )}
        </div>

        <div className="glass-card p-6 rounded-3xl relative overflow-hidden">
          <h2 className="font-bold flex items-center gap-2 mb-4"><Brain className="h-5 w-5 text-primary-400"/> AI Risk Engine</h2>
          
          <div className="flex flex-col items-center justify-center mb-4 mt-2">
            <div className="relative flex items-center justify-center w-32 h-32 text-center">
              <svg className="transform -rotate-90 w-32 h-32 absolute top-0 left-0">
                <circle cx="64" cy="64" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" className="text-surfaceHighlight" />
                <circle 
                  cx="64" cy="64" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={`${liveEnvironment.riskScore > 70 ? 'text-red-500' : liveEnvironment.riskScore > 30 ? 'text-yellow-400' : 'text-green-400'} transition-all duration-1000 ease-out`} 
                />
              </svg>
              <div className="flex flex-col items-center justify-center z-10 w-full">
                <span className="text-3xl font-black drop-shadow-xl">{liveEnvironment.riskScore}</span>
                <span className={`text-xs font-bold uppercase py-0.5 px-2 rounded-full mt-1 
                   ${liveEnvironment.riskScore > 70 ? 'bg-red-500/20 text-red-500' : liveEnvironment.riskScore > 30 ? 'bg-yellow-400/20 text-yellow-400' : 'bg-green-400/20 text-green-400'}`}>
                   {liveEnvironment.riskProfile}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-black/30 p-3 rounded-xl border border-white/5 shadow-inner">
            <div className="text-[10px] text-primary-400 font-mono mb-2 flex items-center gap-1">
              <Activity className="h-3 w-3" /> PREDICTIVE TREND ANALYSIS:
            </div>
            <div className="text-xs font-mono text-gray-300">
              Trend Status: <span className="text-white capitalize">{liveEnvironment.trend || 'stable'}</span>
            </div>
            <div className="text-[10px] text-gray-500 font-mono mt-1">
              AI Confidence: {liveEnvironment.confidence}%
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <div className="glass-card p-6 rounded-3xl border border-primary-500/20">
          <div className="flex justify-between items-center mb-4">
             <h2 className="font-bold flex items-center gap-2"><Zap className="h-5 w-5 text-yellow-400"/> Live Sensor Telemetry</h2>
             <span className="flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
          </div>

          <div className="space-y-3 mb-6">
             <div className={`flex justify-between items-center text-sm px-4 py-3 rounded-xl transition-all ${isAqiTriggered ? 'bg-red-500/20 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-surfaceHighlight'}`}>
               <div className="flex items-center gap-3"><Wind className="h-4 w-4 text-gray-400"/> AQI (&gt;300)</div>
               <div className={`font-bold ${isAqiTriggered ? 'text-red-400' : 'text-white'}`}>{liveEnvironment.aqi}</div>
             </div>
             <div className={`flex justify-between items-center text-sm px-4 py-3 rounded-xl transition-all ${isRainTriggered ? 'bg-red-500/20 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-surfaceHighlight'}`}>
               <div className="flex items-center gap-3"><CloudRain className="h-4 w-4 text-gray-400"/> Rain (&gt;50mm)</div>
               <div className={`font-bold ${isRainTriggered ? 'text-red-400' : 'text-white'}`}>{liveEnvironment.rainfall}mm</div>
             </div>
             <div className={`flex justify-between items-center text-sm px-4 py-3 rounded-xl transition-all ${isTempTriggered ? 'bg-red-500/20 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-surfaceHighlight'}`}>
               <div className="flex items-center gap-3"><Thermometer className="h-4 w-4 text-gray-400"/> Temp (&gt;45°C)</div>
               <div className={`font-bold ${isTempTriggered ? 'text-red-400' : 'text-white'}`}>{liveEnvironment.temperature}°C</div>
             </div>
          </div>

          <button 
            onClick={simulateDisaster} 
            disabled={!policy || simulating}
            className="w-full bg-orange-500/20 hover:bg-orange-500/40 text-orange-400 border border-orange-500/50 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all relative overflow-hidden group"
          >
            <div className="absolute inset-0 w-full h-full bg-white/5 opacity-0 group-hover:opacity-100 transition duration-300"></div>
            👉 {simulating ? 'Simulating Force Majeure...' : 'Simulate Disaster'}
          </button>
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6 rounded-3xl bg-gradient-to-br from-surface to-blue-900/20 border-blue-500/20 h-full flex flex-col justify-center">
            <h2 className="font-bold flex items-center gap-2 mb-4 text-blue-400"><TrendingUp className="h-5 w-5"/> Next Week Prediction</h2>
            <div className="text-xl leading-tight font-medium bg-blue-900/30 p-6 rounded-2xl border border-blue-500/10">
              {nextWeekPrediction}
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-bold mt-10 mb-4 flex items-center gap-2"><Info className="h-5 w-5"/> Ledger & Processing History</h2>
      {claims.length === 0 ? (
        <div className="glass-card p-8 rounded-3xl text-center text-gray-400 border border-dashed border-white/20">
          No payouts yet. If any condition breaches threshold, Smart Contract executes.
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => (
             <motion.div 
               key={claim._id}
               initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
               className={`glass-card p-5 rounded-2xl border-l-4 ${claim.isFraudFlagged ? 'border-red-500 bg-red-900/10' : 'border-green-500'} relative overflow-hidden`}
             >
               <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-4">
                 
                 <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {claim.isFraudFlagged ? (
                         <span className="bg-red-500 text-white text-xs px-2.5 py-1 rounded shadow-[0_0_10px_rgba(239,68,68,0.5)] font-bold flex items-center gap-1">
                           🚨 SUSPICIOUS ACTIVITY DETECTED
                         </span>
                      ) : (
                         <span className="bg-green-500/20 text-green-400 text-xs px-2.5 py-1 rounded font-bold border border-green-500/30">
                           AUTOPAYOUT COMPLETED
                         </span>
                      )}
                      <span className="text-gray-400 text-sm">{new Date(claim.createdAt).toLocaleDateString()} at {new Date(claim.createdAt).toLocaleTimeString()}</span>
                    </div>

                    {!claim.isFraudFlagged && (
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-3">
                        <div>
                          <div className="text-xs text-gray-500 font-mono">Trigger Event:</div>
                          <div className="font-bold text-sm text-gray-300">{claim.triggerEvent} ({claim.triggerValue}{claim.triggerEvent === 'Rainfall'?'mm':claim.triggerEvent === 'Temperature'?'°C':''})</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 font-mono">Rule Matched:</div>
                          <div className="font-bold text-sm text-gray-300">{claim.ruleMatched}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 font-mono">Impact Estimate:</div>
                          <div className="font-bold text-sm text-gray-300">{claim.hoursLost} Hours lost</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 font-mono">Calculated Rate:</div>
                          <div className="font-bold text-sm text-gray-300">₹{claim.hourlyRate}/hr</div>
                        </div>
                      </div>
                    )}
                    
                    {claim.isFraudFlagged && (
                       <div className="space-y-2">
                         <div className="text-sm text-red-300 font-mono bg-red-900/30 inline-block px-3 py-2 rounded">
                           System Flag: {claim.fraudReason}
                         </div>
                         <div className="text-xs text-red-400 font-bold bg-red-500/10 inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/20">
                           <AlertOctagon className="h-3 w-3" /> Fraud Score: {claim.fraudScore}/100
                         </div>
                       </div>
                    )}
                 </div>
                 
                 {!claim.isFraudFlagged && (
                   <div className="xl:text-right bg-black/20 p-4 rounded-xl shrink-0">
                      <div className="text-xs text-green-500/70 font-mono mb-1 text-right">Calculation: ₹{claim.hourlyRate} × {claim.hoursLost}</div>
                      <div className="text-2xl font-black text-green-400 text-right drop-shadow-[0_0_10px_rgba(74,222,128,0.3)]">Final Payout: ₹{claim.payoutAmount}</div>
                   </div>
                 )}
                 
               </div>
             </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

const MapPinIcon = (p) => <svg {...p} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
