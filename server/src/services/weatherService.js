import { HttpError } from '../utils/httpError.js';

const BASE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const METRICS = {
  temperature: { api: 'temperature_2m', label: 'Temperature', unit: '°C' },
  precipitation: { api: 'precipitation', label: 'Precipitation', unit: 'mm' },
  wind: { api: 'wind_speed_10m', label: 'Wind speed', unit: 'km/h' },
  humidity: { api: 'relative_humidity_2m', label: 'Humidity', unit: '%' }
};
const cache = new Map();
const TTL = Number(process.env.CACHE_TTL_MS) || 300000;
const MAX_CACHE = 40;

function validate(q) {
  const latitude = Number(q.latitude), longitude = Number(q.longitude);
  const startDate = q.startDate, endDate = q.endDate;
  const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new HttpError(400, 'Latitude must be between -90 and 90.');
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new HttpError(400, 'Longitude must be between -180 and 180.');
  if (!validDate(startDate) || !validDate(endDate)) throw new HttpError(400, 'Provide valid startDate and endDate in YYYY-MM-DD format.');
  if (startDate > endDate) throw new HttpError(400, 'Start date must be on or before end date.');
  if (endDate > new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'Historical data cannot include future dates.');
  const days = (Date.parse(endDate) - Date.parse(startDate)) / 86400000;
  if (days > 2190) throw new HttpError(400, 'Date range cannot exceed six years (2,190 days).');
  const metrics = String(q.metrics || 'temperature,precipitation,wind,humidity').split(',').filter(Boolean);
  if (!metrics.length || metrics.some(m => !METRICS[m])) throw new HttpError(400, 'Select at least one supported metric.');
  const resolution = ['hourly', 'daily', 'weekly'].includes(q.resolution) ? q.resolution : 'hourly';
  return { latitude, longitude, startDate, endDate, metrics: [...new Set(metrics)], resolution };
}

function aggregateHourly(hourly, metrics, resolution) {
  const times = hourly.time || [];
  const keys = Object.fromEntries(metrics.map(m => [m, METRICS[m].api]));
  const rows = times.map((time, i) => {
    const row = { time };
    for (const [metric, key] of Object.entries(keys)) row[metric] = hourly[key]?.[i] ?? null;
    return row;
  });
  if (resolution === 'hourly') return rows;
  const groups = new Map();
  for (const row of rows) {
    const d = new Date(`${row.time.slice(0, 10)}T00:00:00Z`);
    let key;
    if (resolution === 'daily') key = row.time.slice(0, 10);
    else {
      const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
      key = day.toISOString().slice(0, 10);
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.entries()].map(([time, items]) => {
    const result = { time };
    for (const metric of metrics) {
      const values = items.map(x => x[metric]).filter(Number.isFinite);
      if (!values.length) result[metric] = null;
      else result[metric] = metric === 'precipitation'
        ? Number(values.reduce((a, b) => a + b, 0).toFixed(2))
        : Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2));
    }
    return result;
  });
}

function summarize(rows, metrics) {
  return Object.fromEntries(metrics.map(metric => {
    const values = rows.map(r => r[metric]).filter(Number.isFinite);
    return [metric, values.length ? {
      min: Math.min(...values), max: Math.max(...values),
      average: Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)),
      latest: values.at(-1), count: values.length
    } : { min: null, max: null, average: null, latest: null, count: 0 }];
  }));
}

export async function getHistoricalWeather(query, signal) {
  const params = validate(query);
  const cacheKey = JSON.stringify(params);
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.createdAt < TTL) return { ...cached.value, meta: { ...cached.value.meta, cached: true } };

  const apiMetrics = params.metrics.map(m => METRICS[m].api).join(',');
  const url = new URL(BASE_URL);
  url.search = new URLSearchParams({ latitude: String(params.latitude), longitude: String(params.longitude), start_date: params.startDate, end_date: params.endDate, hourly: apiMetrics, timezone: 'auto' }).toString();
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    const detail = await response.text();
    throw new HttpError(response.status === 400 ? 400 : 502, `Weather provider error (${response.status}). ${detail.slice(0, 160)}`);
  }
  const payload = await response.json();
  if (!payload.hourly?.time?.length) return { rows: [], summary: {}, metrics: METRICS, meta: { ...params, timezone: payload.timezone, cached: false, count: 0 } };
  const rows = aggregateHourly(payload.hourly, params.metrics, params.resolution);
  const value = {
    rows, summary: summarize(rows, params.metrics), metrics: Object.fromEntries(params.metrics.map(m => [m, METRICS[m]])),
    meta: { ...params, timezone: payload.timezone, utcOffsetSeconds: payload.utc_offset_seconds, cached: false, count: rows.length, source: 'Open-Meteo Historical Weather API' }
  };
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(cacheKey, { createdAt: Date.now(), value });
  return value;
}
