const axios = require('axios');

// WAQI API Token (Public for community)
const WAQI_TOKEN = '68b3749c9f697072061034f5979f40e791e3e7f9';

async function getLiveEnvironment(city, workerId = null) {
  try {
    // 1. Fetch Real AQI from WAQI (Direct City Search)
    const aqiRes = await axios.get(`https://api.waqi.info/feed/${encodeURIComponent(city)}/?token=${WAQI_TOKEN}`);
    
    let aqi = 65; // default fallback
    let temperature = 30;
    
    if (aqiRes.data && aqiRes.data.status === 'ok') {
      const data = aqiRes.data.data;
      aqi = data.aqi;
      
      // WAQI returns temp too from the same station
      if (data.iaqi && data.iaqi.t) {
        temperature = data.iaqi.t.v;
      }
    }

    // 2. Mock Rainfall if not available (Standard Rainfall logic)
    // In real prod, we would use a valid weather API key
    const rainfall = 0;

    return {
      aqi,
      temperature,
      rainfall,
      source: 'live-waqi',
      city: city
    };
  } catch (err) {
    console.error('WAQI Fetch error:', err.message);
    return {
      temperature: 31,
      rainfall: 0,
      aqi: 72,
      source: 'fallback'
    };
  }
}

const simulateDisasterForWorker = (workerId, disasterType) => {
  // Simple simulator persist
  return { aqi: 400, rainfall: 80, temperature: 45, source: 'simulated' };
};

module.exports = {
  getLiveEnvironment,
  simulateDisasterForWorker
};
