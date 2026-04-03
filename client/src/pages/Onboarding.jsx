import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, MapPin, DollarSign, Clock, Zap } from 'lucide-react';
import axios from 'axios';
import { State, City } from 'country-state-city';

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: 'Ravi Kumar',
    phone: '9876543210',
    platform: 'Swiggy',
    location: '', // Will be updated by city dropdown
    avgDailyEarnings: 800,
    workHours: 10
  });

  const [plans, setPlans] = useState([]);
  const [workerInfo, setWorkerInfo] = useState(null);
  const [explanation, setExplanation] = useState('');

  // India State and City Logic
  const states = State.getStatesOfCountry("IN");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [cities, setCities] = useState([]);

  const handleStateChange = (e) => {
    const stateCode = e.target.value;
    setSelectedState(stateCode);
    setSelectedCity("");
    setFormData({ ...formData, location: "" });
    setCities(City.getCitiesOfState("IN", stateCode));
  };

  const handleCityChange = (e) => {
    const cityName = e.target.value;
    setSelectedCity(cityName);
    setFormData({ ...formData, location: cityName });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const submitProfile = async () => {
    if (!formData.location) return alert("Please select a valid City");

    setLoading(true);
    try {
      const res = await axios.post('http://localhost:5001/api/onboarding', formData);
      setWorkerInfo(res.data.worker);
      setPlans(res.data.plans);
      setExplanation(res.data.explanation);
      setStep(3); // Show Plans
    } catch (err) {
      console.error(err);
      alert('Error during onboarding');
    }
    setLoading(false);
  };

  const selectPlan = async (plan) => {
    setLoading(true);
    try {
      await axios.post('http://localhost:5001/api/dashboard/subscribe', {
        workerId: workerInfo._id,
        planTier: plan.tier,
        weeklyPremium: plan.premium,
        coverageAmount: plan.coverage
      });
      navigate(`/dashboard/${workerInfo._id}`);
    } catch (err) {
      console.error(err);
      alert('Subscription failed');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto pt-10">
      <AnimatePresence mode="wait">
        
        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
            className="glass-card p-8 rounded-3xl"
          >
            <div className="mb-8">
              <h2 className="text-3xl font-bold mb-2">Welcome to <span className="text-primary-400">GigShield</span></h2>
              <p className="text-gray-400">Let's set up your income protection. First, some basic details.</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <input type="text" name="name" value={formData.name} onChange={handleChange} className="glass-input pl-10 w-full" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Phone Number</label>
                <div className="relative">
                  <PhoneIcon className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <input type="text" name="phone" value={formData.phone} onChange={handleChange} className="glass-input pl-10 w-full" />
                </div>
              </div>
              <button 
                onClick={() => setStep(2)}
                className="w-full btn-primary mt-6 !py-4 text-lg font-bold flex justify-center items-center gap-2"
              >
                Continue to Work Profile <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div 
            key="step2"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
            className="glass-card p-8 rounded-3xl"
          >
             <div className="mb-8">
              <h2 className="text-3xl font-bold mb-2">Work Profile</h2>
              <p className="text-gray-400">Help our AI assess your risk profile based on your region.</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Platform</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <select name="platform" value={formData.platform} onChange={handleChange} className="glass-input pl-10 w-full appearance-none">
                    <option>Swiggy</option>
                    <option>Zomato</option>
                    <option>Blinkit</option>
                    <option>Zepto</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">State</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                    <select value={selectedState} onChange={handleStateChange} className="glass-input pl-10 w-full appearance-none">
                      <option value="">Select State</option>
                      {states.map(state => (
                        <option key={state.isoCode} value={state.isoCode}>{state.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">City</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                    <select 
                      value={selectedCity} 
                      onChange={handleCityChange} 
                      disabled={!selectedState}
                      className="glass-input pl-10 w-full appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="">Select City</option>
                      {cities.map(city => (
                        <option key={city.name} value={city.name}>{city.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Avg Daily Earnings (₹)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                    <input type="number" name="avgDailyEarnings" value={formData.avgDailyEarnings} onChange={handleChange} className="glass-input pl-10 w-full" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Work Hours / Day</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                    <input type="number" name="workHours" value={formData.workHours} onChange={handleChange} className="glass-input pl-10 w-full" />
                  </div>
                </div>
              </div>
              
              <div className="flex gap-4 mt-6">
                <button onClick={() => setStep(1)} className="btn-secondary px-4"><ArrowLeft className="h-5 w-5" /></button>
                <button onClick={submitProfile} disabled={loading} className="flex-1 btn-primary !py-4 text-lg font-bold flex justify-center items-center gap-2">
                  {loading ? 'Analyzing Risk...' : 'Analyze Risk & View Plans'} <Zap className="h-5 w-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div 
            key="step3"
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="w-full"
          >
             <div className="text-center mb-8">
              <div className="inline-block bg-primary-500/20 text-primary-400 px-4 py-1.5 rounded-full font-semibold text-sm mb-4 border border-primary-500/30">
                Risk Profile: {workerInfo?.riskProfile}
              </div>
              <h2 className="text-4xl font-bold mb-4">Choose Your Protection</h2>
              <p className="text-gray-400 max-w-lg mx-auto">{explanation}</p>
              
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 mt-6 max-w-lg mx-auto flex items-center justify-center gap-2 text-orange-400 text-sm">
                <AlertCircle className="h-4 w-4" /> <span>Income loss only. Health & vehicle not covered.</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((plan, idx) => (
                <div key={idx} className="glass-card p-6 flex flex-col justify-between hover:-translate-y-2 transition-transform duration-300 rounded-3xl relative overflow-hidden">
                  {plan.tier === 'Standard' && <div className="absolute top-0 right-0 bg-primary-500 text-white text-xs font-bold px-3 py-1 rounded-bl-xl">POPULAR</div>}
                  <div>
                    <h3 className="text-xl font-bold mb-1">{plan.tier}</h3>
                    <div className="text-3xl font-black text-white mb-2">₹{plan.premium}<span className="text-sm text-gray-500 font-normal">/wk</span></div>
                    <p className="text-gray-400 text-sm mb-6 h-10">{plan.desc}</p>
                    
                    <div className="space-y-3 mb-8">
                      <div className="flex justify-between items-center text-sm border-b border-white/10 pb-2">
                        <span className="text-gray-400">Max Payout</span>
                        <span className="font-bold text-green-400">₹{plan.coverage}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-400">Rainfall & AQI</span>
                        <span className="font-bold text-white"><Check className="h-4 w-4 text-green-400"/></span>
                      </div>
                    </div>
                  </div>
                  
                  <button onClick={() => selectPlan(plan)} disabled={loading} className={`w-full py-3 rounded-xl font-bold transition-all ${plan.tier === 'Standard' ? 'bg-primary-500 hover:bg-primary-400 text-white' : 'bg-surfaceHighlight hover:bg-white/10 border border-white/10'}`}>
                    Select {plan.tier}
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}

// Quick inline icons for simplicity 
const UserIcon = (p) => <svg {...p} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>;
const PhoneIcon = (p) => <svg {...p} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>;
import { ArrowRight, ArrowLeft, Zap as ZapIcon, Check, AlertCircle } from 'lucide-react';
