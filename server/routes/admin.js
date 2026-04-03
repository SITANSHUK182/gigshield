const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const Claim = require('../models/Claim');
const Policy = require('../models/Policy');

router.get('/stats', async (req, res) => {
  try {
    const totalWorkers = await Worker.countDocuments();
    const totalPolicies = await Policy.countDocuments({ status: 'Active' });
    const totalClaims = await Claim.countDocuments();
    
    // Calculate total payout vs pure premium
    const policies = await Policy.find();
    let totalPremium = 0;
    policies.forEach(p => totalPremium += p.weeklyPremium);

    const claims = await Claim.find();
    let totalPayout = 0;
    claims.forEach(c => totalPayout += c.payoutAmount);

    const lossRatio = totalPremium > 0 ? ((totalPayout / totalPremium) * 100).toFixed(2) : 0;
    
    const recentClaims = await Claim.find().populate('worker', 'name phone location').sort({ createdAt: -1 }).limit(10);
    const fraudAlerts = await Claim.find({ isFraudFlagged: true }).populate('worker', 'name').sort({ createdAt: -1 }).limit(5);

    res.json({
      success: true,
      stats: {
        totalWorkers,
        totalPolicies,
        totalClaims,
        totalPremium,
        totalPayout,
        lossRatio
      },
      recentClaims,
      fraudAlerts
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
