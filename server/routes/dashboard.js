const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const Policy = require('../models/Policy');
const Claim = require('../models/Claim');
const { getLiveEnvironment } = require('../services/weather');
const logic = require('../utils/insuranceLogic');

// Get worker dashboard data
router.get('/:workerId', async (req, res) => {
  try {
    const workerId = req.params.workerId;
    const worker = await Worker.findById(workerId).populate('activeCoverage');
    
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }

    const claims = await Claim.find({ worker: workerId }).sort({ createdAt: -1 }).limit(5);

    // Fetch Live Environment Data based on actual location (potentially simulated if overridden)
    const liveEnv = await getLiveEnvironment(worker.location, workerId);
    
    // Update history for trend analysis
    logic.updateWorkerHistory(worker, liveEnv);
    await worker.save();

    // Predictive AI logic / Auto-Retrain check
    const modelStatus = await require('../services/mlTrainer').getModelStatus();
    const aiResult = await logic.predictRisk(liveEnv, worker.historicalData);
    const riskProfile = logic.getRiskProfile(aiResult.score);
    const premiumData = logic.getPremium(riskProfile);
    const aiExplanation = logic.getAiExplanation(liveEnv, modelStatus, aiResult);
    
    let autoClaimResult = null;

    // The REAL TRIGGER SYSTEM - checked automatically during live polling
    if (worker.activeCoverage && liveEnv.source !== 'cache') {
      const policy = worker.activeCoverage;
      let activeTrigger = null;
      let triggerValue = 0;
      
      if (liveEnv.aqi > 300 && policy.triggers.find(t => t.type === 'AQI')) {
         activeTrigger = policy.triggers.find(t => t.type === 'AQI');
         triggerValue = liveEnv.aqi;
      } else if (liveEnv.rainfall > 50 && policy.triggers.find(t => t.type === 'Rainfall')) {
         activeTrigger = policy.triggers.find(t => t.type === 'Rainfall');
         triggerValue = liveEnv.rainfall;
      } else if (liveEnv.temperature > 45 && policy.triggers.find(t => t.type === 'Temperature')) {
         activeTrigger = policy.triggers.find(t => t.type === 'Temperature');
         triggerValue = liveEnv.temperature;
      }

      if (activeTrigger) {
         // Auto process if no recent claim within last 1 hour for this trigger avoiding spam
         const recentClaim = await Claim.findOne({
            worker: workerId,
            triggerEvent: activeTrigger.type,
            createdAt: { $gte: new Date(Date.now() - 3600000) } // 1 hour cooldown
         });

          if (!recentClaim) {
            const { hourlyRate, hoursLost, payout } = logic.calculateClaimPayoutInfo(worker, 4);
            const recentClaimsCount = await Claim.countDocuments({ 
              worker: workerId, 
              createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
            });
            const fraudCheck = await logic.evaluateFraud(worker, payout, liveEnv.city || worker.location, recentClaimsCount);
            const newClaim = new Claim({
              worker: workerId,
              policy: policy._id,
              triggerEvent: activeTrigger.type,
              triggerValue,
              payoutAmount: payout,
              hourlyRate,
              hoursLost,
              status: fraudCheck.status === "APPROVED" ? "Processed" : "Flagged",
              transactionId: fraudCheck.status === "APPROVED" ? `pay_auto_${Math.random().toString(36).substr(2, 9)}` : null,
              ruleMatched: `${activeTrigger.type} > ${activeTrigger.threshold}`,
              isFraudFlagged: fraudCheck.status === "FLAGGED",
              fraudReason: fraudCheck.reasons.length > 0 ? fraudCheck.reasons.join(", ") : "Suspicious activity detected",
              fraudScore: fraudCheck.fraudScore
            });
            await newClaim.save();
            autoClaimResult = newClaim;
          }      }
    }
    
    // IMPORTANT: If simulated trigger is called, activeCoverage premium should be updated visually? 
    // Usually param insurances are fixed, but the prompt says: "Recalculate risk score, Update premium". 
    // We can just return 'updatedPremium' and 'aiExplanation' independently.
    
    const liveEnvironment = {
      aqi: liveEnv.aqi,
      temperature: liveEnv.temperature,
      rainfall: liveEnv.rainfall,
      riskScore: aiResult.score,
      riskProfile,
      confidence: aiResult.confidence,
      source: liveEnv.source
    };

    let nextWeekPrediction = "Stable environment predicted → Premium likely unchanged";
    if (aiResult.score > 60) {
       nextWeekPrediction = "Adverse trends detected → High risk of disruption";
    }

    // Dynamic AI premium calculation explanation
    const dynamicPremium = {
       premiumCalculated: premiumData.total,
       explanation: aiExplanation
    };

    res.json({
      success: true,
      worker,
      claims: autoClaimResult ? [autoClaimResult, ...claims].slice(0,5) : claims,
      liveEnvironment,
      nextWeekPrediction,
      dynamicPremium,
      autoClaimTriggered: !!autoClaimResult,
      autoClaimData: autoClaimResult,
      message: 'Dashboard loaded successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Purchase/Subscribe to a policy
router.post('/subscribe', async (req, res) => {
  try {
    const { workerId, planTier, weeklyPremium, coverageAmount } = req.body;
    const worker = await Worker.findById(workerId);
    
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    // Cancel existing
    if (worker.activeCoverage) {
      await Policy.findByIdAndUpdate(worker.activeCoverage, { status: 'Cancelled' });
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 7);

    // Strict predefined triggers for rule matching transparency
    const policy = new Policy({
      worker: workerId,
      planTier,
      weeklyPremium,
      coverageAmount,
      startDate,
      endDate,
      triggers: [
        { type: 'Rainfall', threshold: 50, payout: 0 }, // Payout will be hourly-rate derived
        { type: 'AQI', threshold: 300, payout: 0 },
        { type: 'Temperature', threshold: 45, payout: 0 }
      ]
    });

    await policy.save();
    
    worker.activeCoverage = policy._id;
    await worker.save();

    res.json({ success: true, policy, message: 'Successfully subscribed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
