import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  CloudSun,
  Download,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import MetricCard from './components/MetricCard';
import DataTable from './components/DataTable';
import { loadWeather, setFilters, toggleMetric } from './features/weather/weatherSlice';
import { metricInfo } from './utils/format';

const WeatherChart = lazy(() => import('./components/WeatherChart'));

const LOCATIONS = [
  { name: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai, India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru, India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'London, UK', latitude: 51.5072, longitude: -0.1276 },
  { name: 'New York, USA', latitude: 40.7128, longitude: -74.006 },
  { name: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Singapore', latitude: 1.3521, longitude: 103.8198 }
];

const ALL_METRICS = Object.keys(metricInfo);

function downloadCsv(rows, metrics) {
  const header = ['timestamp', ...metrics].join(',');
  const body = rows
    .map(row => [row.time, ...metrics.map(metric => row[metric] ?? '')].join(','))
    .join('\n');
  const blob = new Blob([`${header}\n${body}`], {
    type: 'text/csv;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = 'weatherpulse-observations.csv';
  anchor.click();
  URL.revokeObjectURL(url);
}

function App() {
  const dispatch = useDispatch();
  const { filters, data, status, error } = useSelector(state => state.weather);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('weatherpulse-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  });
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [appliedAt, setAppliedAt] = useState(null);
  const [draft, setDraft] = useState({
    startDate: filters.startDate,
    endDate: filters.endDate
  });
  const requestRef = useRef(null);

  const rows = data?.rows || [];
  const selectedMetrics = filters.metrics;
  const locationResults = LOCATIONS.filter(location =>
    location.name.toLowerCase().includes(locationSearch.toLowerCase())
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('weatherpulse-theme', theme);
  }, [theme]);

  const request = useCallback((nextFilters = filters) => {
    if (requestRef.current) requestRef.current.abort();

    const task = dispatch(loadWeather(nextFilters));
    requestRef.current = task;
    task.unwrap()
      .then(() => setAppliedAt(new Date()))
      .catch(() => {});
  }, [dispatch, filters]);

  useEffect(() => {
    request();
    return () => requestRef.current?.abort();
  }, []);

  const dateError = useMemo(() => {
    if (!draft.startDate || !draft.endDate) {
      return 'Choose both a start and end date.';
    }
    if (draft.startDate > draft.endDate) {
      return 'Start date must be before the end date.';
    }
    if (draft.endDate > new Date().toISOString().slice(0, 10)) {
      return 'End date cannot be in the future.';
    }
    const rangeDays = (Date.parse(draft.endDate) - Date.parse(draft.startDate)) / 86400000;
    if (rangeDays > 2190) {
      return 'Choose a range of six years or less.';
    }
    return '';
  }, [draft]);

  const handleLocation = location => {
    const next = {
      ...filters,
      location: location.name,
      latitude: location.latitude,
      longitude: location.longitude
    };

    dispatch(setFilters(next));
    setLocationOpen(false);
    setLocationSearch('');
    request(next);
  };

  const applyDates = () => {
    if (dateError) return;
    const next = { ...filters, ...draft };
    dispatch(setFilters(next));
    request(next);
  };

  const changeResolution = resolution => {
    const next = { ...filters, resolution };
    dispatch(setFilters({ resolution }));
    request(next);
  };

  const changeMetric = metric => {
    if (selectedMetrics.includes(metric) && selectedMetrics.length === 1) return;

    const nextMetrics = selectedMetrics.includes(metric)
      ? selectedMetrics.filter(item => item !== metric)
      : [...selectedMetrics, metric];
    const next = { ...filters, metrics: nextMetrics };

    dispatch(toggleMetric(metric));
    request(next);
  };

  const currentSummary = data?.summary || {};
  const currentDateLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <b>Weather overview</b>
          </div>

          <div className="topbar-right">
            <button
              className="theme-toggle"
              type="button"
              onClick={() => setTheme(current => current === 'light' ? 'dark' : 'light')}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
            </button>

            <div className="top-avatar">WP</div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                <Sparkles size={13} /> CLIMATE INTELLIGENCE
              </div>
              <h1>Weather overview<span>.</span></h1>
              <p className="page-subtitle">
                Explore historical weather patterns and uncover the trends behind your climate.
              </p>
            </div>
            <button
              className="export-btn"
              type="button"
              onClick={() => downloadCsv(rows, selectedMetrics)}
              disabled={!rows.length}
            >
              <Download size={16} /> Export data
            </button>
          </section>

          <section className="filter-panel">
            <div className="filter-heading">
              <div className="filter-heading-icon"><SlidersHorizontal size={16} /></div>
              <div>
                <strong>Data filters</strong>
                <small>Customize your weather dataset</small>
              </div>
              <span className="filter-required">FILTERS <i>•</i> LIVE DATA</span>
            </div>

            <div className="filter-controls">
              <div className="filter-field location-field">
                <label>LOCATION</label>
                <div className="location-control">
                  <button
                    className="location-select"
                    type="button"
                    onClick={() => setLocationOpen(open => !open)}
                  >
                    <MapPin size={16} />
                    <span>{filters.location}</span>
                    <ChevronDown size={15} />
                  </button>

                  {locationOpen && (
                    <div className="location-menu">
                      <div className="location-search">
                        <Search size={14} />
                        <input
                          value={locationSearch}
                          onChange={event => setLocationSearch(event.target.value)}
                          placeholder="Search locations..."
                          autoFocus
                        />
                      </div>
                      {locationResults.map(location => (
                        <button
                          key={location.name}
                          type="button"
                          onClick={() => handleLocation(location)}
                        >
                          <MapPin size={14} />
                          {location.name}
                          {location.name === filters.location && <Check size={14} />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="filter-field">
                <label>FROM DATE</label>
                <input
                  type="date"
                  value={draft.startDate}
                  max={draft.endDate || new Date().toISOString().slice(0, 10)}
                  onChange={event => setDraft(current => ({
                    ...current,
                    startDate: event.target.value
                  }))}
                />
              </div>

              <div className="filter-field">
                <label>TO DATE</label>
                <input
                  type="date"
                  value={draft.endDate}
                  min={draft.startDate}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={event => setDraft(current => ({
                    ...current,
                    endDate: event.target.value
                  }))}
                />
              </div>

              <button
                className="apply-btn"
                type="button"
                onClick={applyDates}
                disabled={!!dateError || status === 'loading'}
              >
                <Search size={15} /> Apply filters
              </button>
            </div>

            {dateError && (
              <div className="inline-error">
                <AlertCircle size={13} /> {dateError}
              </div>
            )}

            <div className="filter-bottom">
              <div className="resolution-group">
                <span>RESOLUTION</span>
                {['hourly', 'daily', 'weekly'].map(resolution => (
                  <button
                    key={resolution}
                    type="button"
                    className={filters.resolution === resolution ? 'resolution-active' : ''}
                    onClick={() => changeResolution(resolution)}
                  >
                    {resolution[0].toUpperCase() + resolution.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="section-heading">
            <div>
              <h2>Key metrics</h2>
              <p>Latest readings across your selected period</p>
            </div>
          </section>

          <section className="metrics-grid">
            {ALL_METRICS.map(metric => (
              <MetricCard
                key={metric}
                metric={metric}
                stats={currentSummary[metric]}
                selected={selectedMetrics.includes(metric)}
                onClick={() => changeMetric(metric)}
              />
            ))}
          </section>

          <section className="chart-panel">
            <div className="panel-header">
              <div>
                <div className="panel-title-row">
                  <h2>Weather trends</h2>
                  <span className="chart-live-dot" />
                </div>
                <p>Historical observations over time · Zoom and pan to explore</p>
              </div>

              <div className="chart-controls">
                <span className="chart-period">{filters.startDate} — {filters.endDate}</span>
                <button
                  className="icon-btn"
                  type="button"
                  title="Refresh data"
                  onClick={() => request()}
                  disabled={status === 'loading'}
                >
                  <RefreshCw size={15} className={status === 'loading' ? 'spin' : ''} />
                </button>
              </div>
            </div>

            <div className="metric-toggles">
              {ALL_METRICS.map(metric => (
                <button
                  key={metric}
                  type="button"
                  onClick={() => changeMetric(metric)}
                  className={selectedMetrics.includes(metric) ? 'toggle-active' : ''}
                >
                  <i style={{ background: metricInfo[metric].color }} />
                  {metricInfo[metric].short}
                </button>
              ))}
            </div>

            {status === 'loading' && !data ? (
              <div className="chart-skeleton"><div /><div /><div /></div>
            ) : status === 'failed' && !data ? (
              <div className="state-message">
                <AlertCircle size={24} />
                <strong>We couldn't load this dataset</strong>
                <span>{error}</span>
                <button type="button" onClick={() => request()}>
                  <RefreshCw size={14} /> Try again
                </button>
              </div>
            ) : rows.length === 0 ? (
              <div className="state-message">
                <CloudSun size={25} />
                <strong>No weather observations found</strong>
                <span>Try a different location or date range.</span>
              </div>
            ) : (
              <>
                <div className="chart-area">
                  <Suspense fallback={<div className="chart-skeleton"><div /><div /><div /></div>}>
                    <WeatherChart
                      rows={rows}
                      metrics={selectedMetrics}
                      resolution={filters.resolution}
                      theme={theme}
                    />
                  </Suspense>
                </div>
                {status === 'loading' && (
                  <div className="refresh-indicator">
                    <RefreshCw size={13} className="spin" /> Updating dataset…
                  </div>
                )}
              </>
            )}

            {status === 'failed' && data && (
              <div className="inline-error">
                <AlertCircle size={14} /> {error} Showing the last successful result.
              </div>
            )}
          </section>

          <section className="section-heading table-heading">
            <div>
              <h2>Weather observations</h2>
              <p>Detailed records for the selected metrics</p>
            </div>
          </section>

          <section className="table-panel">
            {status === 'failed' && !data ? (
              <div className="table-empty">Data unavailable. Retry the request to view observations.</div>
            ) : (
              <DataTable
                rows={rows}
                metrics={selectedMetrics}
                resolution={filters.resolution}
              />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
