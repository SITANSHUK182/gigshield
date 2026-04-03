const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  planTier: { type: String, enum: ['Basic', 'Standard', 'Premium'], required: true },
  weeklyPremium: { type: Number, required: true },
  coverageAmount: { type: Number, required: true }, // Max payout
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['Active', 'Expired', 'Cancelled'], default: 'Active' },
  triggers: [{
    type: { type: String, enum: ['Rainfall', 'AQI', 'Temperature', 'Curfew'] },
    threshold: { type: Number }, // e.g., 50 for Rainfall, 300 for AQI
    payout: { type: Number } // Payout if this trigger hits
  }]
}, { timestamps: true });

module.exports = mongoose.model('Policy', policySchema);
