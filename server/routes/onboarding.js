const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const { getLiveEnvironment } = require('../services/weather');
const logic = require('../utils/insuranceLogic');

router.post('/', async (req, res) => {
  try {
    const { name, phone, platform, location, avgDailyEarnings, workHours } = req.body;
    
    // Check if worker already exists
    let worker = await Worker.findOne({ phone });
    
    // Calculate accurate score based on exact mathematical requirement
    const liveEnv = await getLiveEnvironment(location);
    const riskScore = logic.calculateRiskMath(liveEnv);
    const riskProfile = logic.getRiskProfile(riskScore);
    const premiumData = logic.getPremium(riskProfile);
    const aiExplanation = logic.getAiExplanation(liveEnv, riskProfile, premiumData.adj);
    
    if (worker) {
      worker.name = name;
      worker.platform = platform;
      worker.location = location;
      worker.avgDailyEarnings = avgDailyEarnings;
      worker.workHours = workHours;
      worker.riskProfile = riskProfile;
      await worker.save();
    } else {
      worker = new Worker({
        name, phone, platform, location, avgDailyEarnings, workHours, riskProfile
      });
      await worker.save();
    }
    
    // Hard code to 3 exact plan tiers with only math-correct values for standard
    const plans = [
      { tier: 'Basic', premium: premiumData.total, coverage: premiumData.total * 15, desc: 'Coverage for extreme events only' },
      { tier: 'Standard', premium: premiumData.total + 20, coverage: (premiumData.total + 20) * 15, desc: 'Balanced coverage for most weather conditions' },
      { tier: 'Premium', premium: premiumData.total + 40, coverage: (premiumData.total + 40) * 15, desc: 'Maximum protection including minor disruptions' }
    ];
    
    res.json({
      success: true,
      worker,
      plans,
      explanation: aiExplanation,
      riskScore: riskScore
    });
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

module.exports = router;
