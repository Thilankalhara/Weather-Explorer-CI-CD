import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { validateCoordinates, weatherRequestUrl } from '../src/weather.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp({
    fetchImpl: async (url) => {
      const parsed = new URL(url);
      if (parsed.hostname === 'geocoding-api.open-meteo.com') {
        if (parsed.searchParams.get('name') === 'Unavailable') {
          return new Response(null, { status: 503 });
        }
        return Response.json({
          results: [{ id: 1, name: parsed.searchParams.get('name'), latitude: 38.72, longitude: -9.14 }],
        });
      }
      if (parsed.searchParams.get('latitude') === '-80') {
        return new Response(null, { status: 503 });
      }
      return Response.json({ timezone: 'Europe/Lisbon', current: { temperature_2m: 20 } });
    },
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('validates geographic coordinate boundaries', () => {
  assert.equal(validateCoordinates('90', '-180'), true);
  assert.equal(validateCoordinates('-90', '180'), true);
  assert.equal(validateCoordinates('90.1', '0'), false);
  assert.equal(validateCoordinates('0', 'NaN'), false);
  assert.equal(validateCoordinates('', ''), false);
});

test('builds a seven-day forecast request with current, hourly, and daily fields', () => {
  const url = weatherRequestUrl('38.72', '-9.14');
  assert.equal(url.searchParams.get('forecast_days'), '7');
  assert.equal(url.searchParams.get('timezone'), 'auto');
  assert.match(url.searchParams.get('current'), /apparent_temperature/);
  assert.match(url.searchParams.get('hourly'), /precipitation_probability/);
  assert.match(url.searchParams.get('daily'), /sunrise/);
});

test('health endpoint reports a healthy API', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('location search rejects short input and returns matching places', async () => {
  const invalid = await fetch(`${baseUrl}/api/locations/search?name=x`);
  assert.equal(invalid.status, 400);

  const tooLong = await fetch(`${baseUrl}/api/locations/search?name=${'A'.repeat(101)}`);
  assert.equal(tooLong.status, 400);

  const response = await fetch(`${baseUrl}/api/locations/search?name=Lisbon`);
  assert.equal(response.status, 200);
  assert.equal((await response.json())[0].name, 'Lisbon');
});

test('weather endpoint rejects invalid coordinates and returns forecast data', async () => {
  const invalid = await fetch(`${baseUrl}/api/weather?latitude=91&longitude=0`);
  assert.equal(invalid.status, 400);

  const response = await fetch(`${baseUrl}/api/weather?latitude=38.72&longitude=-9.14`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).timezone, 'Europe/Lisbon');
});

test('provider failures return explicit gateway errors', async () => {
  const search = await fetch(`${baseUrl}/api/locations/search?name=Unavailable`);
  assert.equal(search.status, 502);
  assert.deepEqual(await search.json(), {
    error: 'Location search is temporarily unavailable.',
  });

  const weather = await fetch(`${baseUrl}/api/weather?latitude=-80&longitude=25`);
  assert.equal(weather.status, 502);
  assert.deepEqual(await weather.json(), {
    error: 'Weather data is temporarily unavailable.',
  });
});
