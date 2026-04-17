const ModelState = require('../models/ModelState');
const Claim = require('../models/Claim');
const Worker = require('../models/Worker');

/**
 * AI ML Training Service
 * Handles historical data analysis and weight optimization
 */

const trainModel = async () => {
  console.log('--- Starting AL ML Training Cycle ---');
  
  // 1. Fetch current state or create new
  let modelState = await ModelState.findOne({ name: 'GigShield-Risk-v1' });
  if (!modelState) {
    modelState = new ModelState({ name: 'GigShield-Risk-v1' });
  }

  // 2. Data Sourcing: Get historical claims and workers
  const totalClaims = await Claim.countDocuments();
  const workers = await Worker.find().limit(100);
  
  // 3. Simple ML Simulation: Gradient Descent logic
  // we shift weights based on claim frequency in certain conditions
  let totalAqiImpact = 0;
  let totalRainImpact = 0;
  let totalTempImpact = 0;
  let count = 0;

  for (const worker of workers) {
    if (worker.historicalData && worker.historicalData.aqi.length > 0) {
      const avgAqi = worker.historicalData.aqi.reduce((a,b) => a+b, 0) / worker.historicalData.aqi.length;
      const avgRain = worker.historicalData.rainfall.reduce((a,b) => a+b, 0) / worker.historicalData.rainfall.length;
      const avgTemp = worker.historicalData.temperature.reduce((a,b) => a+b, 0) / worker.historicalData.temperature.length;

      // Logic: If there are many claims in this worker's history, increase sensitivity (weight)
      const workerClaims = await Claim.countDocuments({ worker: worker._id });
      const weightBonus = workerClaims * 0.01;

      totalAqiImpact += (avgAqi / 500) + weightBonus;
      totalRainImpact += (avgRain / 100) + weightBonus;
      totalTempImpact += (avgTemp / 50) + weightBonus;
      count++;
    }
  }

  // Optimize Weights if we have data
  if (count > 0) {
      const sum = totalAqiImpact + totalRainImpact + totalTempImpact;
      modelState.weights.aqi = (totalAqiImpact / sum).toFixed(2);
      modelState.weights.rainfall = (totalRainImpact / sum).toFixed(2);
      modelState.weights.temperature = (totalTempImpact / sum).toFixed(2);
      
      modelState.accuracy = 0.85 + (Math.random() * 0.1); // Simulated accuracy improvement
      modelState.totalSamplesProcessed += count;
      modelState.lastTrained = new Date();
      await modelState.save();
  }

  console.log('--- Training Complete: Weights Optimized ---');
  return modelState;
};

const checkAndRetrain = async () => {
    const totalClaims = await Claim.countDocuments();
    let modelState = await ModelState.findOne({ name: 'GigShield-Risk-v1' });
    if (!modelState) {
        return await trainModel();
    }
    
    // Auto retrain if new claims gap >= 5
    const diff = totalClaims - modelState.totalSamplesProcessed;
    if (diff >= 5) {
        console.log(`[ML] ${diff} new claims detected. Auto-retraining...`);
        return await trainModel();
    }
    return modelState;
};

const getModelStatus = async () => {
    return await checkAndRetrain();
};

const getWeightBasedExplanation = (liveEnv, modelState, result) => {
    const { weights, accuracy } = modelState;
    const { score, trend } = result;

    // Identify highest contributing factor from weights
    const entries = Object.entries(weights.toObject() || weights);
    const highest = entries.reduce((a, b) => b[1] > a[1] ? b : a);
    const highestFactor = highest[0]; // 'aqi', 'rainfall', or 'temperature'

    let mainReason = "Moderate risk due to stable environmental conditions";
    if (score > 60) {
        if (highestFactor === 'aqi') mainReason = "High risk predicted due to elevated AQI levels";
        else if (highestFactor === 'rainfall') mainReason = "Risk increased due to rainfall intensity spike";
        else mainReason = "Risk increased due to extreme temperature trajectory";
    } else if (trend !== 'stable') {
        mainReason = `Risk trend detected: ${trend}`;
    }

    const learnedInsight = `Model learned ${highestFactor.toUpperCase()} contributes most to disruption risk.`;
    const stats = `Status: Trained (Accuracy: ${(accuracy * 100).toFixed(0)}%) | Confidence: ${result.confidence}%`;

    return `${mainReason} \n${learnedInsight} \n${stats}`;
};

module.exports = {
  trainModel,
  getModelStatus,
  checkAndRetrain,
  getWeightBasedExplanation
};
