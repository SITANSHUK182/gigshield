/**
 * AI Risk Engine Logic
 * This module handles predictive risk scoring, trend analysis, and dynamic AI explanations.
 */

const ModelState = require('../models/ModelState');

const predictRisk = async (liveEnv, historicalData = null) => {
  // 1. Fetch learned weights from ML Training state
  let modelState = await ModelState.findOne({ name: 'GigShield-Risk-v1' });
  const weights = modelState ? modelState.weights : { aqi: 0.4, rainfall: 0.3, temperature: 0.3 };
  const accuracy = modelState ? modelState.accuracy : 0.85;

  // 1. Initial base weighted logic
  const aqiScore = (Math.min(liveEnv.aqi, 500) / 500) * (weights.aqi * 100);
  const rainScore = (Math.min(liveEnv.rainfall, 100) / 100) * (weights.rainfall * 100);
  const tempScore = (Math.min(liveEnv.temperature, 50) / 50) * (weights.temperature * 100);
  
  let baseScore = aqiScore + rainScore + tempScore;

  let trendAdjustment = 0;
  let detectedTrend = 'stable';

  // 2. Trend Analysis (if historical data exists)
  if (historicalData && historicalData.aqi && historicalData.aqi.length >= 2) {
    const aqiTrend = calculateTrend(historicalData.aqi, liveEnv.aqi);
    const rainTrend = calculateTrend(historicalData.rainfall, liveEnv.rainfall);
    const tempTrend = calculateTrend(historicalData.temperature, liveEnv.temperature);

    // If major indicators are rising, increase risk
    if (aqiTrend === 'rising') {
        trendAdjustment += 5;
        detectedTrend = 'rising AQI';
    }
    if (rainTrend === 'rising') {
        trendAdjustment += 8;
        detectedTrend = 'rising rainfall';
    }
    
    // Cap adjustment
    trendAdjustment = Math.min(trendAdjustment, 15);
  }

  // 3. Add slight randomness (±5%) to simulate ML behavior
  const randomness = (Math.random() * 10 - 5); // between -5 and +5
  
  let finalScore = Math.round(baseScore + trendAdjustment + randomness);
  finalScore = Math.min(Math.max(finalScore, 0), 100);

  // Confidence Score derived from ML model accuracy
  const confidenceScore = Math.floor(accuracy * 100);

  return {
    score: finalScore,
    trend: detectedTrend,
    confidence: confidenceScore
  };
};

const calculateTrend = (history, live) => {
  if (!history || history.length === 0) return 'stable';
  const lastVal = history[history.length - 1];
  const threshold = lastVal * 0.1; // 10% change threshold
  
  if (live > lastVal + threshold) return 'rising';
  if (live < lastVal - threshold) return 'falling';
  return 'stable';
};

const getRiskProfile = (score) => {
  if (score <= 35) return 'Low';
  if (score <= 70) return 'Medium';
  return 'High';
};

const getPremium = (riskLevel) => {
  if (riskLevel === 'Low') return { total: 30, adj: 0 };
  if (riskLevel === 'Medium') return { total: 55, adj: 25 };
  if (riskLevel === 'High') return { total: 85, adj: 55 };
  return { total: 30, adj: 0 };
};

const getAiExplanation = (liveEnv, modelState, result) => {
  const mlTrainer = require('../services/mlTrainer');
  return mlTrainer.getWeightBasedExplanation(liveEnv, modelState, result);
};

const updateWorkerHistory = (worker, liveEnv) => {
  if (!worker.historicalData) {
    worker.historicalData = { aqi: [], rainfall: [], temperature: [] };
  }
  
  worker.historicalData.aqi.push(liveEnv.aqi);
  worker.historicalData.rainfall.push(liveEnv.rainfall);
  worker.historicalData.temperature.push(liveEnv.temperature);

  // Keep last 5
  if (worker.historicalData.aqi.length > 5) {
    worker.historicalData.aqi.shift();
    worker.historicalData.rainfall.shift();
    worker.historicalData.temperature.shift();
  }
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

/**
 * Intelligent Fraud Detection System
 * Evaluates suspicious activity based on rule-based scoring
 */
const evaluateFraud = async (worker, payoutAmount, locationOfEvent, recentClaimsCount) => {
  let fraudScore = 0;
  const reasons = [];

  // 1. HIGH DELIVERY SPIKE CHECK (> 2x average)
  if (worker.avgDeliveries > 0 && worker.totalDeliveriesToday > worker.avgDeliveries * 2) {
    fraudScore += 30;
    reasons.push("High delivery spike detected");
  }

  // 2. FREQUENT CLAIMS CHECK (> 3 in recent period)
  if (recentClaimsCount > 3) {
    fraudScore += 25;
    reasons.push("Multiple frequent claims detected");
  }

  // 3. LOW ACTIVITY + HIGH CLAIM (Deliveries < 5 and Payout > 300)
  if (worker.totalDeliveriesToday < 5 && payoutAmount > 300) {
    fraudScore += 25;
    reasons.push("Low activity but high payout requested");
  }

  // 4. LOCATION MISMATCH
  if (locationOfEvent && worker.location && locationOfEvent.toLowerCase() !== worker.location.toLowerCase()) {
    fraudScore += 40;
    reasons.push("Location mismatch between event and worker profile");
  }

  // 5. SUBSCRIPTION VALIDATION (handled in route but added for score consistency)
  if (!worker.activeCoverage) {
    fraudScore += 100;
    reasons.push("User not subscribed to any plan");
  }

  const status = fraudScore >= 50 ? "FLAGGED" : "APPROVED";
  const risk = fraudScore >= 50 ? "HIGH" : (fraudScore > 20 ? "MEDIUM" : "LOW");

  return {
    success: status === "APPROVED",
    risk,
    fraudScore,
    status,
    message: status === "FLAGGED" ? "Suspicious activity detected" : "Claim verified",
    reasons
  };
};

module.exports = {
  predictRisk,
  getRiskProfile,
  getPremium,
  getAiExplanation,
  updateWorkerHistory,
  calculateClaimPayoutInfo,
  evaluateFraud
};
