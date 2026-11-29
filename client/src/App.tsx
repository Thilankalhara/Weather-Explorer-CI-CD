import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock3,
  Droplets,
  Heart,
  MapPin,
  Moon,
  Search,
  Sun,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getWeather, searchLocations } from './api';
import type { Location, TemperatureUnit, WeatherData } from './types';
import {
  formatHour,
  formatLocalTime,
  formatTemperature,
  formatWeekday,
  weatherDescription,
  weatherIcon,
} from './weather';

const STORAGE_KEYS = {
  favourites: 'weather-explorer-favourites',
  recent: 'weather-explorer-recent',
  unit: 'weather-explorer-unit',
  theme: 'weather-explorer-theme',
};

function readFavourites(): Location[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.favourites) ?? '[]');
    return Array.isArray(stored) ? (stored as Location[]) : [];
  } catch {
    return [];
  }
}

function readRecent(): Location[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.recent) ?? '[]');
    return Array.isArray(stored) ? (stored as Location[]).slice(0, 5) : [];
  } catch {
    return [];
  }
}

function getStoredUnit(): TemperatureUnit {
  return localStorage.getItem(STORAGE_KEYS.unit) === 'fahrenheit' ? 'fahrenheit' : 'celsius';
}

function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Location[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [favourites, setFavourites] = useState<Location[]>(readFavourites);
  const [recent, setRecent] = useState<Location[]>(readRecent);
  const [unit, setUnit] = useState<TemperatureUnit>(getStoredUnit);
  const [theme, setTheme] = useState<'light' | 'dark'>(
    localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light',
  );
  const [searching, setSearching] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.unit, unit);
  }, [unit]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favourites, JSON.stringify(favourites));
  }, [favourites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recent));
  }, [recent]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!selectedLocation) return undefined;
    let active = true;

    async function loadWeather() {
      setLoadingWeather(true);
      setError('');
      try {
        const data = await getWeather(selectedLocation!);
        if (active) setWeather(data);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load weather.');
          setWeather(null);
        }
      } finally {
        if (active) setLoadingWeather(false);
      }
    }

    void loadWeather();
    const refresh = window.setInterval(() => void loadWeather(), 15 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, [selectedLocation]);

  const isFavourite = useMemo(
    () => selectedLocation && favourites.some((item) => item.id === selectedLocation.id),
    [favourites, selectedLocation],
  );

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = query.trim();
    if (!name) {
      setResults([]);
      return;
    }

    setSearching(true);
    setError('');
    try {
      setResults(await searchLocations(name));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to search locations.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  function chooseLocation(location: Location) {
    setSelectedLocation(location);
    setRecent((current) => [
      location,
      ...current.filter((item) => item.id !== location.id),
    ].slice(0, 5));
    setQuery('');
    setResults([]);
  }

  function toggleFavourite() {
    if (!selectedLocation) return;
    setFavourites((current) =>
      current.some((item) => item.id === selectedLocation.id)
        ? current.filter((item) => item.id !== selectedLocation.id)
        : [selectedLocation, ...current],
    );
  }

  const current = weather?.current;
  const timezone = weather?.timezone ?? selectedLocation?.timezone ?? 'UTC';
  const localClock = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  }).format(now);
  const visibleHours = weather?.hourly.time.slice(0, 24) ?? [];
  const temperatureForUnit = (value: number) =>
    unit === 'fahrenheit' ? (value * 9) / 5 + 32 : value;
  const hourlyChartData = visibleHours.map((time, index) => ({
    label: formatHour(time),
    temperature: Number(temperatureForUnit(weather?.hourly.temperature_2m[index] ?? 0).toFixed(1)),
    rain: weather?.hourly.precipitation_probability[index] ?? 0,
    wind: weather?.hourly.wind_speed_10m[index] ?? 0,
  }));
  const dailyChartData = weather?.daily.time.map((date, index) => ({
    label: index === 0 ? 'Today' : formatWeekday(date),
    high: Number(temperatureForUnit(weather.daily.temperature_2m_max[index]).toFixed(1)),
    low: Number(temperatureForUnit(weather.daily.temperature_2m_min[index]).toFixed(1)),
    rain: weather.daily.precipitation_probability_max[index] ?? 0,
  })) ?? [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Weather Explorer home">
          <span className="brand-mark"><Sun size={21} /></span>
          <span>weather<span className="brand-accent">explorer</span></span>
        </a>
        <div className="topbar-actions">
          <span className="live-label"><span className="live-dot" /> LIVE FORECAST</span>
          <button
            className="icon-button theme-toggle"
            type="button"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            onClick={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>

      <section className="welcome-row">
        <div>
          <p className="eyebrow">YOUR WEATHER, AT A GLANCE</p>
          <h1>Find your kind of <span>day.</span></h1>
          <p className="welcome-copy">A little sunshine, wherever you are.</p>
        </div>
        <form className="search-form" onSubmit={(event) => void handleSearch(event)}>
          <Search size={19} aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search any city..."
            aria-label="Search any city"
          />
          <button type="submit" disabled={searching || !query.trim()}>
            {searching ? 'Searching' : 'Search'}
          </button>
          {results.length > 0 && (
            <div className="search-results" role="listbox" aria-label="Location results">
              {results.map((location) => (
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  key={`${location.id}-${location.latitude}`}
                  onClick={() => chooseLocation(location)}
                >
                  <MapPin size={16} />
                  <span>
                    <strong>{location.name}</strong>
                    <small>{[location.admin1, location.country].filter(Boolean).join(', ')}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </form>
      </section>

      {error && <div className="alert" role="alert">{error}</div>}

      {!selectedLocation ? (
        <section className="empty-state">
          <div className="empty-icon"><MapPin size={27} /></div>
          <h2>Where to, weather-wise?</h2>
          <p>Search for a city above to see its current conditions and forecast.</p>
          {favourites.length > 0 && (
            <div className="favourite-chips">
              <span>YOUR SAVED PLACES</span>
              {favourites.map((location) => (
                <button type="button" key={location.id} onClick={() => chooseLocation(location)}>
                  <MapPin size={14} /> {location.name}
                </button>
              ))}
            </div>
          )}
          {recent.length > 0 && (
            <div className="recent-chips">
              <span>RECENT SEARCHES</span>
              {recent.map((location) => (
                <button
                  type="button"
                  key={`recent-${location.id}-${location.latitude}`}
                  onClick={() => chooseLocation(location)}
                >
                  <Clock3 size={13} /> {location.name}
                </button>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <section className="location-heading">
            <div className="location-name">
              <div className="location-pin"><MapPin size={19} /></div>
              <div>
                <h2>{selectedLocation.name}</h2>
                <p>{[selectedLocation.admin1, selectedLocation.country].filter(Boolean).join(', ')}</p>
              </div>
            </div>
            <div className="location-actions">
              <span className="local-time"><Clock3 size={15} /> {localClock}</span>
              <button
                type="button"
                className={`save-button${isFavourite ? ' saved' : ''}`}
                onClick={toggleFavourite}
              >
                <Heart size={16} fill={isFavourite ? 'currentColor' : 'none'} />
                {isFavourite ? 'Saved' : 'Save place'}
              </button>
            </div>
          </section>

          {loadingWeather && !weather ? (
            <section className="loading-card" aria-live="polite">
              <span className="spinner" /> Gathering the latest forecast...
            </section>
          ) : current ? (
            <>
              <section className="dashboard-grid">
                <article className="current-card">
                  <div className="current-card-top">
                    <div>
                      <p className="card-overline">RIGHT NOW</p>
                      <p className="current-condition">{weatherDescription(current.weather_code)}</p>
                    </div>
                    <span className="current-icon" aria-hidden="true">
                      {weatherIcon(current.weather_code, current.is_day === 1)}
                    </span>
                  </div>
                  <div className="temperature-row">
                    <span className="big-temperature">{formatTemperature(current.temperature_2m, unit)}</span>
                    <span className="feels-like">
                      Feels like {formatTemperature(current.apparent_temperature, unit)}
                    </span>
                  </div>
                  <div className="current-card-bottom">
                    <span><MapPin size={14} /> {selectedLocation.name}</span>
                    <div className="unit-toggle" aria-label="Temperature units">
                      <button
                        type="button"
                        aria-pressed={unit === 'celsius'}
                        onClick={() => setUnit('celsius')}
                      >°C</button>
                      <button
                        type="button"
                        aria-pressed={unit === 'fahrenheit'}
                        onClick={() => setUnit('fahrenheit')}
                      >°F</button>
                    </div>
                  </div>
                </article>

                <MetricCard icon={<Droplets size={18} />} label="HUMIDITY" value={`${current.relative_humidity_2m}%`} detail="Relative humidity" />
                <MetricCard icon={<Wind size={18} />} label="WIND" value={`${Math.round(current.wind_speed_10m)} km/h`} detail={`${Math.round(current.wind_direction_10m)}° direction`} />
                <MetricCard icon={<ArrowDown size={18} />} label="PRESSURE" value={`${Math.round(current.pressure_msl)} hPa`} detail="At sea level" />
                <MetricCard icon={<Sun size={18} />} label="UV INDEX" value={current.uv_index.toFixed(1)} detail="Stay sun aware" />
                <MetricCard icon={<Droplets size={18} />} label="PRECIPITATION" value={`${current.precipitation.toFixed(1)} mm`} detail="Currently falling" />
                <MetricCard icon={<Wind size={18} />} label="VISIBILITY" value={`${(current.visibility / 1000).toFixed(1)} km`} detail="Horizontal range" />
                <MetricCard icon={<ArrowUp size={18} />} label="SUNRISE / SUNSET" value={weather.daily.sunrise[0] ? formatLocalTime(weather.daily.sunrise[0], timezone) : '—'} detail={weather.daily.sunset[0] ? `Sunset ${formatLocalTime(weather.daily.sunset[0], timezone)}` : 'Local time'} />
              </section>

              <section className="forecast-panel">
                <div className="section-heading">
                  <div>
                    <p className="card-overline">THE NEXT 24 HOURS</p>
                    <h2>Hourly forecast</h2>
                  </div>
                  <span className="section-note">Scroll to explore <span aria-hidden="true">→</span></span>
                </div>
                <div className="hourly-list">
                  {visibleHours.map((time, index) => {
                    const isNow = time === current.time.slice(0, 13);
                    return (
                      <div className={`hour-item${isNow ? ' hour-now' : ''}`} key={time}>
                        <span className="hour-time">{isNow ? 'Now' : formatHour(time)}</span>
                        <span className="hour-icon" aria-hidden="true">
                          {weatherIcon(weather.hourly.weather_code[index])}
                        </span>
                        <strong>{formatTemperature(weather.hourly.temperature_2m[index], unit)}</strong>
                        <span className="hour-rain"><Droplets size={12} />{weather.hourly.precipitation_probability[index] ?? 0}%</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="analytics-panel forecast-panel">
                <div className="section-heading">
                  <div>
                    <p className="card-overline">FORECAST ANALYTICS</p>
                    <h2>Temperature, rain & wind</h2>
                  </div>
                  <span className="section-note">Next 24 hours · {unit === 'celsius' ? '°C' : '°F'}</span>
                </div>
                <div className="chart-grid">
                  <article className="chart-card">
                    <h3>Temperature</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart data={hourlyChartData} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
                        <defs>
                          <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#508be4" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#508be4" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 9 }} interval={3} />
                        <YAxis tick={{ fill: 'var(--muted)', fontSize: 9 }} />
                        <Tooltip
                          contentStyle={{ borderColor: 'var(--line)', borderRadius: 10, background: 'var(--surface)', color: 'var(--ink)' }}
                          formatter={(value) => [`${value}${unit === 'celsius' ? '°C' : '°F'}`, 'Temperature']}
                        />
                        <Area type="monotone" dataKey="temperature" stroke="#508be4" strokeWidth={2} fill="url(#temperatureFill)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </article>
                  <article className="chart-card">
                    <h3>Rain probability</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={hourlyChartData} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
                        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 9 }} interval={3} />
                        <YAxis domain={[0, 100]} tick={{ fill: 'var(--muted)', fontSize: 9 }} />
                        <Tooltip
                          contentStyle={{ borderColor: 'var(--line)', borderRadius: 10, background: 'var(--surface)', color: 'var(--ink)' }}
                          formatter={(value) => [`${value}%`, 'Rain']}
                        />
                        <Line type="monotone" dataKey="rain" stroke="#52bd88" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </article>
                  <article className="chart-card">
                    <h3>Wind speed</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={hourlyChartData} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
                        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 9 }} interval={3} />
                        <YAxis tick={{ fill: 'var(--muted)', fontSize: 9 }} />
                        <Tooltip
                          contentStyle={{ borderColor: 'var(--line)', borderRadius: 10, background: 'var(--surface)', color: 'var(--ink)' }}
                          formatter={(value) => [`${value} km/h`, 'Wind']}
                        />
                        <Line type="monotone" dataKey="wind" stroke="#e7a84b" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </article>
                  <article className="chart-card">
                    <h3>7-day temperatures</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={dailyChartData} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
                        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 9 }} />
                        <YAxis tick={{ fill: 'var(--muted)', fontSize: 9 }} />
                        <Tooltip
                          contentStyle={{ borderColor: 'var(--line)', borderRadius: 10, background: 'var(--surface)', color: 'var(--ink)' }}
                        />
                        <Line type="monotone" dataKey="high" name="High" stroke="#508be4" strokeWidth={2} dot={{ r: 2 }} />
                        <Line type="monotone" dataKey="low" name="Low" stroke="#52bd88" strokeWidth={2} dot={{ r: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </article>
                </div>
              </section>

              <section className="forecast-panel weekly-panel">
                <div className="section-heading">
                  <div>
                    <p className="card-overline">PLAN AHEAD</p>
                    <h2>7-day forecast</h2>
                  </div>
                  <span className="section-note">Local time · {timezone}</span>
                </div>
                <div className="daily-list">
                  {weather.daily.time.map((date, index) => (
                    <div className={`day-row${index === 0 ? ' today-row' : ''}`} key={date}>
                      <span className="day-name">{index === 0 ? 'Today' : formatWeekday(date)}</span>
                      <span className="day-date">{date.slice(5).replace('-', '/')}</span>
                      <span className="day-condition">
                        <span aria-hidden="true">{weatherIcon(weather.daily.weather_code[index])}</span>
                        {weatherDescription(weather.daily.weather_code[index])}
                      </span>
                      <span className="day-rain"><Droplets size={13} />{weather.daily.precipitation_probability_max[index] ?? 0}%</span>
                      <span className="day-range">
                        <strong>{formatTemperature(weather.daily.temperature_2m_max[index], unit)}</strong>
                        <span className="range-track"><i style={{ left: `${rangeOffset(weather.daily.temperature_2m_min[index])}%`, width: `${rangeWidth(weather.daily.temperature_2m_min[index], weather.daily.temperature_2m_max[index])}%` }} /></span>
                        <span>{formatTemperature(weather.daily.temperature_2m_min[index], unit)}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>
              <p className="attribution">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · Coordinates {selectedLocation.latitude.toFixed(2)}, {selectedLocation.longitude.toFixed(2)}</p>
            </>
          ) : null}
        </>
      )}

      <footer className="site-footer">
        <span>Made for curious skies <span aria-hidden="true">✦</span></span>
        <span>Weather Explorer · Open-Meteo</span>
      </footer>
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className="metric-icon">{icon}</span>
        <span className="card-overline">{label}</span>
      </div>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
    </article>
  );
}

function rangeOffset(min: number): number {
  return Math.max(0, Math.min(75, ((min + 10) / 50) * 100));
}

function rangeWidth(min: number, max: number): number {
  return Math.max(12, Math.min(82, ((max - min) / 50) * 100));
}

export default App;
