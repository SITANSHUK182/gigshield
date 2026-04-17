const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  platform: { type: String, required: true },
  location: { type: String, required: true },
  avgDailyEarnings: { type: Number, required: true },
  workHours: { type: Number, required: true },
  riskProfile: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  historicalData: {
    aqi: [Number],
    rainfall: [Number],
    temperature: [Number]
  },
  avgDeliveries: { type: Number, default: 0 },
  totalDeliveriesToday: { type: Number, default: 0 },
  activeCoverage: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Worker', workerSchema);
