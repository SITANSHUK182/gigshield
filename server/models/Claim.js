const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  policy: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true },
  triggerEvent: { type: String, required: true }, // e.g., 'AQI'
  triggerValue: { type: Number, required: true }, // e.g., 350
  
  // Ledger Transparency details
  hourlyRate: { type: Number, required: true },
  hoursLost: { type: Number, required: true },
  payoutAmount: { type: Number, required: true },
  
  status: { type: String, enum: ['Pending', 'Processed', 'Failed', 'Flagged'], default: 'Processed' },
  transactionId: { type: String },
  ruleMatched: { type: String }, // e.g. "AQI > 300"
  
  isFraudFlagged: { type: Boolean, default: false },
  fraudReason: { type: String },
  fraudScore: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Claim', claimSchema);
