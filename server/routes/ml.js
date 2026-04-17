const express = require('express');
const router = express.Router();
const mlService = require('../services/mlTrainer');

// Manually trigger ML training
router.post('/train', async (req, res) => {
  try {
    const newState = await mlService.trainModel();
    res.json({
      success: true,
      message: 'Model trained successfully with new historical data',
      modelState: newState
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Training failed' });
  }
});

// Get model status
router.get('/status', async (req, res) => {
  try {
    const state = await mlService.getModelStatus();
    res.json({ success: true, modelState: state });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Fetch failed' });
  }
});

module.exports = router;
