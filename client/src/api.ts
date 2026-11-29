import type { Location, WeatherData } from './types';

export function searchLocations(name: string): Promise<Location[]> {
  return requestDirectLocations(name);
}

export function getWeather(location: Location): Promise<WeatherData> {
  return requestDirectWeather(location);
}

async function requestDirectLocations(name: string): Promise<Location[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({
    name,
    count: '8',
    language: 'en',
    format: 'json',
  }).toString();
  const response = await fetch(url);
  const body: unknown = await response.json();
  if (!response.ok) {
    throw new Error('Location search is temporarily unavailable.');
  }
  if (typeof body !== 'object' || body === null || !('results' in body)) {
    return [];
  }
  return Array.isArray(body.results) ? body.results as Location[] : [];
}

async function requestDirectWeather(location: Location): Promise<WeatherData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    timezone: 'auto',
    forecast_days: '7',
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'is_day',
      'precipitation',
      'weather_code',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
      'uv_index',
      'visibility',
    ].join(','),
    hourly: [
      'temperature_2m',
      'precipitation_probability',
      'weather_code',
      'wind_speed_10m',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'sunrise',
      'sunset',
    ].join(','),
  }).toString();
  const response = await fetch(url);
  const body: unknown = await response.json();
  if (!response.ok) {
    throw new Error('Weather data is temporarily unavailable.');
  }
  return body as WeatherData;
}
