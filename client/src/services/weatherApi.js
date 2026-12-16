import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 12000 });
const OPEN_METEO_URL = 'https://archive-api.open-meteo.com/v1/archive';
const CACHE_PREFIX = 'weatherpulse:data:';
const CACHE_TTL = 5 * 60 * 1000;

const METRICS = {
  temperature: { api: 'temperature_2m', label: 'Temperature', unit: '°C' },
  precipitation: { api: 'precipitation', label: 'Precipitation', unit: 'mm' },
  wind: { api: 'wind_speed_10m', label: 'Wind speed', unit: 'km/h' },
  humidity: { api: 'relative_humidity_2m', label: 'Humidity', unit: '%' }
};

function cacheKey(params) {
  return [
    params.latitude,
    params.longitude,
    params.startDate,
    params.endDate,
    params.resolution,
    [...params.metrics].sort().join(',')
  ].join('|');
}

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (!cached?.savedAt || Date.now() - cached.savedAt > CACHE_TTL) {
      sessionStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return { ...cached.data, meta: { ...cached.data.meta, cached: true } };
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    // Keep this cache small and session-scoped so it never grows indefinitely.
    const keys = Object.keys(sessionStorage).filter(item => item.startsWith(CACHE_PREFIX));
    if (keys.length >= 4) sessionStorage.removeItem(keys[0]);
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({
      savedAt: Date.now(),
      data
    }));
  } catch {
    // Storage may be unavailable or full; live API requests still work.
  }
}

function aggregateRows(hourly, metrics, resolution) {
  const rows = (hourly.time || []).map((time, index) => {
    const row = { time };
    metrics.forEach(metric => {
      row[metric] = hourly[METRICS[metric].api]?.[index] ?? null;
    });
    return row;
  });

  if (resolution === 'hourly') return rows;

  const groups = new Map();
  rows.forEach(row => {
    const date = new Date(`${row.time.slice(0, 10)}T00:00:00Z`);
    let key = row.time.slice(0, 10);
    if (resolution === 'weekly') {
      date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
      key = date.toISOString().slice(0, 10);
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });

  return [...groups.entries()].map(([time, items]) => {
    const result = { time };
    metrics.forEach(metric => {
      const values = items.map(item => item[metric]).filter(Number.isFinite);
      if (!values.length) result[metric] = null;
      else if (metric === 'precipitation') {
        result[metric] = Number(values.reduce((sum, value) => sum + value, 0).toFixed(2));
      } else {
        result[metric] = Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
      }
    });
    return result;
  });
}

function summarize(rows, metrics) {
  return Object.fromEntries(metrics.map(metric => {
    const values = rows.map(row => row[metric]).filter(Number.isFinite);
    if (!values.length) {
      return [metric, { min: null, max: null, average: null, latest: null, count: 0 }];
    }
    return [metric, {
      min: Math.min(...values),
      max: Math.max(...values),
      average: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)),
      latest: values[values.length - 1],
      count: values.length
    }];
  }));
}

async function fetchDirectFromOpenMeteo(params, signal) {
  const query = new URLSearchParams({
    latitude: String(params.latitude),
    longitude: String(params.longitude),
    start_date: params.startDate,
    end_date: params.endDate,
    hourly: params.metrics.map(metric => METRICS[metric].api).join(','),
    timezone: 'auto'
  });

  const response = await fetch(`${OPEN_METEO_URL}?${query.toString()}`, {
    signal,
    headers: { Accept: 'application/json' }
  });

  const payload = await response.json();
  if (!response.ok || payload.error) {
    throw new Error(payload.reason || `Open-Meteo returned HTTP ${response.status}`);
  }

  const rows = aggregateRows(payload.hourly || {}, params.metrics, params.resolution);
  return {
    rows,
    summary: summarize(rows, params.metrics),
    metrics: Object.fromEntries(params.metrics.map(metric => [metric, METRICS[metric]])),
    meta: {
      ...params,
      timezone: payload.timezone,
      utcOffsetSeconds: payload.utc_offset_seconds,
      cached: false,
      count: rows.length,
      source: 'Open-Meteo Historical Weather API',
      delivery: 'direct'
    }
  };
}

function isCancelled(error, signal) {
  return signal?.aborted || error?.name === 'AbortError' || error?.code === 'ERR_CANCELED';
}

export async function fetchHistoricalWeather(params, signal) {
  const key = cacheKey(params);
  const cached = readCache(key);
  if (cached) return cached;

  // Fast path: call the CORS-enabled Open-Meteo API directly from the browser.
  // This avoids waiting for the Express proxy when the server's outbound
  // connection is slow or unavailable.
  try {
    const data = await fetchDirectFromOpenMeteo(params, signal);
    writeCache(key, data);
    return data;
  } catch (directError) {
    if (isCancelled(directError, signal)) throw directError;

    // Resilience path: use Express if the browser cannot reach Open-Meteo.
    try {
      const response = await api.get('/weather/historical', {
        params: { ...params, metrics: params.metrics.join(',') },
        signal
      });
      writeCache(key, response.data);
      return response.data;
    } catch (backendError) {
      if (isCancelled(backendError, signal)) throw backendError;
      const detail = backendError.response?.data?.error || backendError.message;
      const error = new Error(
        `Weather data could not be loaded. Direct API: ${directError.message}. Backend: ${detail}.`
      );
      error.cause = backendError;
      throw error;
    }
  }
}
