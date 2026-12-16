export const metricInfo = {
  temperature: { label: 'Temperature', short: 'Temp', unit: '°C', color: '#f59e0b', icon: 'thermometer' },
  precipitation: { label: 'Precipitation', short: 'Rain', unit: 'mm', color: '#38bdf8', icon: 'cloud-rain' },
  wind: { label: 'Wind speed', short: 'Wind', unit: 'km/h', color: '#a78bfa', icon: 'wind' },
  humidity: { label: 'Humidity', short: 'Humidity', unit: '%', color: '#34d399', icon: 'droplets' }
};
export const formatValue = (value, digits = 1) => Number.isFinite(value) ? Number(value).toFixed(digits) : '—';
export const formatDate = (value, resolution = 'hourly') => {
  const [day, clock = ''] = String(value).split('T');
  const date = new Date(`${day}T00:00:00Z`);
  const label = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: resolution === 'hourly' ? undefined : '2-digit', timeZone: 'UTC' });
  return resolution === 'hourly' ? `${label} ${clock.slice(0, 5)}` : label;
};
