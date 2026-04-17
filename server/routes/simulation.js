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

    // FIX: Only allow payout if the simulated value exceeds the threshold
    if (value <= trigger.threshold) {
        return res.json({ 
          success: false, 
          message: `Conditions not met: ${type} is ${value}, which is below the threshold of ${trigger.threshold}` 
        });
    }

    // ANALYZE FOR FRAUD PATTERNS
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentClaimsCount = await Claim.countDocuments({
      worker: worker._id,
      createdAt: { $gte: sevenDaysAgo }
    });

    const targetHoursLost = 4;
    const { hourlyRate, hoursLost, payout } = logic.calculateClaimPayoutInfo(worker, targetHoursLost);

    // Using the same robust fraud engine as the automation system
    // FIX: Using the location from request if provided (for mismatch simulation) or fallback to worker location
    const eventLocation = req.body.location || worker.location;
    const fraudCheck = await logic.evaluateFraud(worker, payout, eventLocation, recentClaimsCount);

    const claim = new Claim({
      worker: worker._id,
      policy: policy._id,
      triggerEvent: type,
      triggerValue: value,
      payoutAmount: payout,
      hourlyRate,
      hoursLost,
      status: fraudCheck.status === 'APPROVED' ? 'Processed' : 'Flagged',
      transactionId: fraudCheck.status === 'APPROVED' ? `pay_${Math.random().toString(36).substr(2, 9)}` : null,
      ruleMatched: `${type} > ${trigger.threshold}`,
      isFraudFlagged: fraudCheck.status === 'FLAGGED',
      fraudReason: fraudCheck.reasons.length > 0 ? fraudCheck.reasons.join(", ") : "Suspicious activity detected",
      fraudScore: fraudCheck.fraudScore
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

// Admin global trigger (Implemented)
router.post('/trigger-event', async (req, res) => {
  try {
    const { eventType, value, location } = req.body;
    
    // Find all workers with active protection
    const workers = await Worker.find({ activeCoverage: { $exists: true } });
    
    let claimsCreated = 0;
    let fraudFlags = 0;

    for (const worker of workers) {
      const policy = await Policy.findById(worker.activeCoverage);
      if (!policy) continue;

      const trigger = policy.triggers.find(t => t.type === eventType);
      // If the event value is higher than policy threshold, a claim is triggered
      if (!trigger || value <= trigger.threshold) continue;

      // ANALYZE FOR FRAUD PATTERNS
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentClaimsCount = await Claim.countDocuments({
        worker: worker._id,
        createdAt: { $gte: sevenDaysAgo }
      });

      const targetHoursLost = 4;
      const { hourlyRate, hoursLost, payout } = logic.calculateClaimPayoutInfo(worker, targetHoursLost);

      // CRITICAL: Pass the Admin's event location to evaluate if it matches worker's profile
      const fraudCheck = await logic.evaluateFraud(worker, payout, location, recentClaimsCount);

      const claim = new Claim({
        worker: worker._id,
        policy: policy._id,
        triggerEvent: eventType,
        triggerValue: value,
        payoutAmount: payout,
        hourlyRate,
        hoursLost,
        status: fraudCheck.status === 'APPROVED' ? 'Processed' : 'Flagged',
        transactionId: fraudCheck.status === 'APPROVED' ? `pay_${Math.random().toString(36).substr(2, 9)}` : null,
        ruleMatched: `${eventType} > ${trigger.threshold}`,
        isFraudFlagged: fraudCheck.status === 'FLAGGED',
        fraudReason: fraudCheck.reasons.length > 0 ? fraudCheck.reasons.join(", ") : "Suspicious activity detected",
        fraudScore: fraudCheck.fraudScore
      });

      await claim.save();
      claimsCreated++;
      if (claim.isFraudFlagged) fraudFlags++;
    }

    res.json({ 
       success: true, 
       claimsCreated, 
       fraudFlags, 
       message: `Global event ${eventType} in ${location} processed.` 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
