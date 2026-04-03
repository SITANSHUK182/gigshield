// Risk Calculation based on exactly normalized math
const calculateRiskMath = (liveEnv) => {
  // score = (AQI / 500) * 40 + (Rainfall / 100) * 30 + (Temperature / 50) * 30
  const aqiScore = (Math.min(liveEnv.aqi, 500) / 500) * 40;
  const rainScore = (Math.min(liveEnv.rainfall, 100) / 100) * 30;
  const tempScore = (Math.min(liveEnv.temperature, 50) / 50) * 30;
  
  let totalScore = Math.round(aqiScore + rainScore + tempScore);
  return Math.min(Math.max(totalScore, 0), 100);
};

const getRiskProfile = (score) => {
  // 0-30 = Low, 31-70 = Medium, 71-100 = High
  if (score <= 30) return 'Low';
  if (score <= 70) return 'Medium';
  return 'High';
};

const getPremium = (riskLevel) => {
  // Base = 30. Low=30, Medium=50, High=80.
  if (riskLevel === 'Low') return { total: 30, adj: 0 };
  if (riskLevel === 'Medium') return { total: 50, adj: 20 };
  if (riskLevel === 'High') return { total: 80, adj: 50 };
  return { total: 30, adj: 0 }; // Fallback
};

const getAiExplanation = (liveEnv, profile, adjBase) => {
  if (profile === 'Low') {
    return 'Premium = ₹30 base (Low Risk Zone)';
  }
  
  // Create explanation based on triggers
  const triggers = [];
  if (liveEnv.aqi > 100) triggers.push('AQI');
  if (liveEnv.rainfall > 5) triggers.push('rainfall');
  if (liveEnv.temperature > 35) triggers.push('temperature');
  
  const reasonsStr = triggers.length > 0 ? triggers.join(' and ') : 'environmental conditions';
  return `Premium = ₹30 base + ₹${adjBase} risk adjustment due to ${profile.toLowerCase()} ${reasonsStr}`;
};

const calculateClaimPayoutInfo = (worker, targetHoursLost = 4) => {
  const hourlyRate = Math.round(worker.avgDailyEarnings / worker.workHours);
  const payout = hourlyRate * targetHoursLost;
  return {
    hourlyRate,
    hoursLost: targetHoursLost,
    payout
  };
};

module.exports = {
  calculateRiskMath,
  getRiskProfile,
  getPremium,
  getAiExplanation,
  calculateClaimPayoutInfo
};
