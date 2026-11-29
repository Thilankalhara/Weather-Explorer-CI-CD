import cors from 'cors';
import express from 'express';
import { validateCoordinates, weatherRequestUrl } from './weather.js';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

async function fetchProviderJson(fetchImpl, url) {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`Provider responded with status ${response.status}`);
  }
  return response.json();
}

export function createApp({ fetchImpl = fetch, corsOrigin = process.env.CORS_ORIGIN } = {}) {
  const app = express();
  const origins = (corsOrigin ?? 'http://localhost:5173').split(',').map((origin) => origin.trim());

  app.use(cors({ origin: origins }));
  app.use(express.json());

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.get('/api/locations/search', async (request, response) => {
    const name = typeof request.query.name === 'string' ? request.query.name.trim() : '';
    if (name.length < 2 || name.length > 100) {
      return response.status(400).json({ error: 'Search must be between 2 and 100 characters.' });
    }

    const url = new URL(GEOCODING_URL);
    url.search = new URLSearchParams({
      name,
      count: '8',
      language: 'en',
      format: 'json',
    }).toString();

    try {
      const data = await fetchProviderJson(fetchImpl, url);
      response.json(Array.isArray(data.results) ? data.results : []);
    } catch (error) {
      console.error('Geocoding provider request failed:', error);
      response.status(502).json({ error: 'Location search is temporarily unavailable.' });
    }
  });

  app.get('/api/weather', async (request, response) => {
    const { latitude, longitude } = request.query;
    if (
      typeof latitude !== 'string' ||
      typeof longitude !== 'string' ||
      !validateCoordinates(latitude, longitude)
    ) {
      return response.status(400).json({ error: 'Provide valid latitude and longitude coordinates.' });
    }

    try {
      const data = await fetchProviderJson(fetchImpl, weatherRequestUrl(latitude, longitude));
      response.json(data);
    } catch (error) {
      console.error('Weather provider request failed:', error);
      response.status(502).json({ error: 'Weather data is temporarily unavailable.' });
    }
  });

  return app;
}
