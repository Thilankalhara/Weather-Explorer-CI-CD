# Weather Explorer

Weather Explorer is a full-stack weather forecasting application. Search for locations around the world and explore current conditions, hourly forecasts, and a seven-day forecast.

> **Project status:** Initial runnable version. Location search, current weather, hourly and seven-day forecasts, charts, recent searches, saved places, temperature units, theme switching, backend tests, and pull-request CI are implemented.

## Planned technology

- **Frontend:** React, TypeScript, and Recharts
- **Backend:** Node.js and Express
- **Weather data:** Open-Meteo Geocoding and Forecast APIs
- **Testing and quality:** Vitest, Node.js tests, and ESLint
- **Delivery:** GitHub Actions and Docker, with a Vercel frontend and Render backend

## Features

- Search worldwide locations and select a city using Open-Meteo geocoding.
- View current temperature, feels-like temperature, humidity, wind, pressure, UV, visibility, precipitation, and sunrise/sunset.
- Explore hourly conditions and a seven-day forecast.
- Save favourite locations in browser storage.
- Keep recent location searches in browser storage.
- Explore hourly temperature, rain probability, wind, and seven-day temperature charts.
- Switch between Celsius and Fahrenheit and between light and dark themes.
- Handle loading and API errors and refresh weather every 15 minutes.

## Getting started

### Requirements

- Node.js 22 or later
- npm

### Run locally

```bash
npm ci
npm run dev
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:3001`. Vite proxies `/api` requests to the backend during development. Weather and geocoding data are provided by Open-Meteo; no API key is required.

Copy `.env.example` to `.env` to customize the backend port or allowed CORS origin.

### Verify changes

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The same checks run in GitHub Actions for pushes and pull requests.

## CI/CD learning path

This repository includes a first CI workflow. Continue learning the pipeline in stages:

1. Extend tests for frontend behavior and backend error cases.
2. Keep dependency installation, tests, linting, TypeScript checks, and builds green in CI.
3. Add Docker image builds and a container health check.
4. Configure Vercel and Render deployments and environment settings.
5. Add post-deployment checks and require CI status checks in branch protection.

See [Project documentation](docs/PROJECT_DOCUMENTATION.md) for architecture, API details, milestones, and CI/CD explanations.

## Project documentation

- [Project documentation and CI/CD learning guide](docs/PROJECT_DOCUMENTATION.md)
