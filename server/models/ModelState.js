const mongoose = require('mongoose');

const modelStateSchema = new mongoose.Schema({
  name: { type: String, default: 'GigShield-Risk-v1' },
  weights: {
    aqi: { type: Number, default: 0.4 },
    rainfall: { type: Number, default: 0.3 },
    temperature: { type: Number, default: 0.3 }
  },
  intercept: { type: Number, default: 0 },
  accuracy: { type: Number, default: 0.85 },
  lastTrained: { type: Date, default: Date.now },
  totalSamplesProcessed: { type: Number, default: 0 }
});

module.exports = mongoose.model('ModelState', modelStateSchema);
