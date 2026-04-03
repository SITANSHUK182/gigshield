const express = require('express');
const router = express.Router();
const Policy = require('../models/Policy');
const Claim = require('../models/Claim');
const Worker = require('../models/Worker');
const { simulateDisasterForWorker } = require('../services/weather');
const logic = require('../utils/insuranceLogic');

router.post('/simulate-worker', async (req, res) => {
  try {
    const { workerId, type } = req.body; 
    
    const worker = await Worker.findById(workerId);
    if (!worker || !worker.activeCoverage) return res.status(404).json({ success: false, message: 'Worker/Policy not found' });

    const policy = await Policy.findById(worker.activeCoverage);
    if (!policy) return res.status(404).json({ success: false });

    // Triggers disaster in weather.js in-memory mocks for this specific worker
    const simulatedEnvData = simulateDisasterForWorker(workerId, type);
    
    // Determine the exact triggered value
    let value = 0;
    if (type === 'AQI') value = simulatedEnvData.aqi;
    if (type === 'Rainfall') value = simulatedEnvData.rainfall;
    if (type === 'Temperature') value = simulatedEnvData.temperature;

    const trigger = policy.triggers.find(t => t.type === type);
    if (!trigger) return res.json({ success: false, message: 'Trigger type not covered by policy' });

    // Fraud Detection check (2 within 5 mins means >= 1 existing within 5 minutes + current incoming)
    // Actually the logic says "if 2 claims within 5 minutes -> flag".
    // Let's count existing claims in last 5 minutes.
    const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recentClaimsCount = await Claim.countDocuments({
      worker: worker._id,
      createdAt: { $gte: fiveMinsAgo }
    });

    let isFraudFlagged = false;
    let fraudReason = null;

    if (recentClaimsCount >= 1) { // Current + 1 recent = 2 claims
      isFraudFlagged = true;
      fraudReason = 'Suspicious activity detected';
    }

    // Exact Claim Calculation
    // payout = hourlyRate × hoursLost
    const targetHoursLost = 4;
    const { hourlyRate, hoursLost, payout } = logic.calculateClaimPayoutInfo(worker, targetHoursLost);

    const claim = new Claim({
      worker: worker._id,
      policy: policy._id,
      triggerEvent: type,
      triggerValue: value,
      payoutAmount: payout,
      hourlyRate,
      hoursLost,
      status: isFraudFlagged ? 'Flagged' : 'Processed',
      transactionId: `pay_${Math.random().toString(36).substr(2, 9)}`,
      ruleMatched: `${type} > ${trigger.threshold}`,
      isFraudFlagged,
      fraudReason
    });

    await claim.save();

    res.json({
      success: true,
      message: `Simulated ${type} spike to ${value}. Claim created.`,
      claim
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Admin global trigger (simplified)
router.post('/trigger-event', async (req, res) => {
  // Keeping this stub just so admin panel simulation button doesn't crash
  res.json({ success: true, claimsCreated: 0, fraudFlags: 0, results: [] });
});

module.exports = router;
