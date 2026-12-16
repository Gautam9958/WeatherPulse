import { getHistoricalWeather } from '../services/weatherService.js';
export async function historical(req, res, next) {
  const controller = new AbortController();
  res.on('close', () => { if (!res.writableEnded) controller.abort(); });
  try { res.json(await getHistoricalWeather(req.query, controller.signal)); }
  catch (error) { if (error.name !== 'AbortError') next(error); }
}
