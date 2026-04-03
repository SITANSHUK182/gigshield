const axios = require('axios');

// In-memory simulation tracking dict format: { workerId: { aqi, rainfall, temperature, timestamp } }
const userMocks = {};
let lastKnownData = {};

// Optional: Provide a valid OpenWeatherMap API key in .env
// Fallback logic exists to prevent crashes if key is invalid/missing
const API_KEY = process.env.OPENWEATHER_API_KEY || 'mock_key';

async function getCityCoordinates(city) {
  try {
    const res = await axios.get(`http://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`);
    if (res.data && res.data.length > 0) {
      return {
        lat: res.data[0].lat,
        lon: res.data[0].lon,
        country: res.data[0].country
      };
    }
  } catch (err) {
    console.warn('[OpenWeatherMap] Geocoding API failed (likely missing API key). Falling back...');
  }
  return { lat: 19.0760, lon: 72.8777, country: 'IN' }; // Default fallback Mumbai
}

async function getLiveEnvironment(city, workerId = null) {
  // If there's an active mock for this worker that hasn't expired (e.g. valid for 60 seconds)
  if (workerId && userMocks[workerId] && (Date.now() - userMocks[workerId].timestamp < 60000)) {
    return userMocks[workerId].data;
  }

  try {
    const coords = await getCityCoordinates(city);
    
    // Fetch weather (Temp & Rain) via OpenWeatherMap
    const weatherRes = await axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${API_KEY}&units=metric`);
    const temperature = weatherRes.data?.main?.temp || 30;
    
    // Rainfall data is optional in OneWeather response (1h)
    const rainfall = weatherRes.data?.rain ? (weatherRes.data.rain['1h'] || 0) : 0;

    // Fetch AQI via OpenWeatherMap Pollution API
    const aqiRes = await axios.get(`http://api.openweathermap.org/data/2.5/air_pollution?lat=${coords.lat}&lon=${coords.lon}&appid=${API_KEY}`);
    
    // OpenWeather AQI is 1-5. Map to standard US AQI scale approximately for logic consistency:
    // 1=Good(20), 2=Fair(60), 3=Moderate(120), 4=Poor(180), 5=Very Poor(300+)
    const owmAqiIndex = aqiRes.data?.list[0]?.main?.aqi || 2;
    const aqiMap = { 1: 30, 2: 70, 3: 130, 4: 210, 5: 350 };
    const aqi = aqiMap[owmAqiIndex] || 50;

    const liveData = {
      temperature,
      rainfall,
      aqi,
      coords,
      source: 'live'
    };

    // Cache the successful latest pull
    lastKnownData[city] = liveData;

    return liveData;
  } catch (error) {
    console.warn("[OpenWeatherMap] Weather/AQI fetch failed. Using fallback.", error.response?.data?.message || error.message);
    
    if (lastKnownData[city]) {
      return { ...lastKnownData[city], source: 'cache' };
    }

    return {
      temperature: 31,
      rainfall: 0,
      aqi: 65,
      coords: { lat: 19.0760, lon: 72.8777 },
      source: 'fallback'
    };
  }
}

const simulateDisasterForWorker = (workerId, disasterType) => {
  const mockParams = {
    aqi: 70,
    rainfall: 0,
    temperature: 30,
    coords: { lat: 19.0760, lon: 72.8777 },
    source: 'simulated'
  };

  if (disasterType === 'AQI') mockParams.aqi = Math.floor(Math.random() * (400 - 320 + 1)) + 320;
  if (disasterType === 'Rainfall') mockParams.rainfall = Math.floor(Math.random() * (100 - 60 + 1)) + 60;
  if (disasterType === 'Temperature') mockParams.temperature = Math.floor(Math.random() * (50 - 46 + 1)) + 46;

  userMocks[workerId] = {
    timestamp: Date.now(),
    data: mockParams
  };

  return mockParams;
};

module.exports = {
  getCityCoordinates,
  getLiveEnvironment,
  simulateDisasterForWorker
};
