import { ArrowDownRight, ArrowUpRight, CloudRain, Droplets, Thermometer, Wind } from 'lucide-react';
import { formatValue, metricInfo } from '../utils/format';

const icons = {
  temperature: Thermometer,
  precipitation: CloudRain,
  wind: Wind,
  humidity: Droplets
};

export default function MetricCard({ metric, stats, selected, onClick }) {
  const info = metricInfo[metric];
  const Icon = icons[metric];
  const values = stats || {};
  const progress = values.min != null && values.max != null && values.max !== values.min
    ? Math.max(8, Math.min(100, ((values.latest - values.min) / (values.max - values.min)) * 100))
    : 50;

  return (
    <button
      className={`metric-card ${selected ? 'metric-selected' : ''}`}
      onClick={onClick}
      style={{ '--metric-color': info.color }}
      type="button"
    >
      <div className="metric-card-top">
        <span className="metric-icon"><Icon size={18} /></span>
        <span className="metric-name">{info.label}</span>
        <span className="metric-menu" aria-hidden="true">···</span>
      </div>
      <div className="metric-value">
        {formatValue(values.latest)}<span>{info.unit}</span>
      </div>
      <div className="metric-footer">
        <span className="metric-range">
          <ArrowDownRight size={13} /> {formatValue(values.min)}
          <i />
          <ArrowUpRight size={13} /> {formatValue(values.max)}
        </span>
        <span className="metric-period">MIN / MAX</span>
      </div>
      <div className="metric-progress">
        <span style={{ width: `${progress}%` }} />
      </div>
    </button>
  );
}
