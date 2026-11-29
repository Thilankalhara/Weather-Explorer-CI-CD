# Weather Explorer — Project Documentation

## 1. Overview

Weather Explorer is a responsive web application for searching worldwide locations and viewing current weather and forecasts. Users find a place, choose a result, and see weather data for that location's latitude and longitude.

The initial implementation provides location search, current conditions, hourly and seven-day forecasts, saved places, unit and theme preferences, backend tests, CI, and a GitHub Pages deployment for the frontend. The map, weather alert integration, frontend tests, containerization, and independent backend hosting remain future milestones.

## 2. Goals

- Build a useful full-stack application with React, TypeScript, Node.js, and Express.
- Integrate Open-Meteo geocoding and forecast data.
- Practice API design, data validation, testing, and maintainable frontend/backend boundaries.
- Learn CI/CD by adding automated checks before automating deployment.
- Containerize the application and deploy the frontend and backend independently.

## 3. Planned technology

| Area | Planned technology |
| --- | --- |
| Frontend | React, TypeScript, HTML, and CSS |
| Charts | Recharts |
| Backend | Node.js and Express |
| Weather and geocoding | Open-Meteo APIs |
| Frontend tests | Vitest and an appropriate React testing library |
| Backend tests | Node.js test runner or Vitest |
| Code quality | ESLint and TypeScript compiler |
| CI/CD | GitHub Actions |
| Containerization | Docker and Docker Compose |
| Hosting | Vercel for the frontend; Render for the backend |

The current workspace contains a React/TypeScript client, an Express API, Node's built-in test runner, ESLint, TypeScript checks, a GitHub Actions CI workflow, and a GitHub Pages deployment workflow for the static frontend. The Express API is not deployed by GitHub Pages; containerization and independent backend hosting are not configured yet.

## 4. Product requirements

### Location search and selection

- Search for locations worldwide.
- Show useful identifying details such as city, region, and country.
- Let users select a result and use its coordinates to request weather.
- Make it straightforward to switch locations.

### Current conditions

Display temperature, feels-like temperature, a human-readable condition, humidity, wind speed and direction, precipitation, pressure, UV index, visibility, sunrise, sunset, and local date and time where the data source provides them.

### Forecasts and analytics

- Show an hourly forecast covering the next 24 hours, with temperature, condition, and precipitation probability.
- Show a seven-day forecast with weekday/date, high and low temperatures, conditions, and precipitation probability.
- Use charts for hourly and weekly temperature, rain probability, and wind speed.
- Keep hourly content usable on narrow screens, for example with horizontal scrolling.

### Preferences and map

- Save favourite locations and recent searches in browser `localStorage`.
- Allow users to remove favourites and quickly revisit saved places.
- Support Celsius/Fahrenheit and light/dark themes.
- Display the selected location on a map with its coordinates.

### Reliability and usability

- Provide responsive layouts for desktop, tablet, and mobile.
- Show loading and error states rather than leaving users uncertain when a request fails.
- Refresh weather data periodically without interrupting the user's current view.
- Include weather alerts only if a dependable source is selected and its coverage is understood.

## 5. Proposed architecture

```text
Browser (React + TypeScript)
    |
    | HTTPS JSON requests
    v
Express REST API
    |
    +--> Open-Meteo Geocoding API
    |
    +--> Open-Meteo Forecast API
```

The browser should own presentation and user preferences. The Express service should provide a stable application API, validate query parameters, call the external services, and return predictable response shapes. Keep API-provider details behind the backend boundary so the frontend does not need to assemble provider requests.

Suggested initial application layout (to create as implementation begins):

```text
weather-explorer/
  client/       # React application
  server/       # Express API
  docs/         # Project and operational documentation
  .github/
    workflows/  # GitHub Actions workflows
```

Adapt this structure to the chosen tooling when scaffolding the project; it is a proposal, not an existing file tree.

## 6. Proposed API contract

The initial backend implements these routes:

| Method and route | Purpose | Example query |
| --- | --- | --- |
| `GET /api/health` | Report that the backend is responding | None |
| `GET /api/locations/search` | Search for matching places | `?name=Lisbon` |
| `GET /api/weather` | Retrieve weather for coordinates | `?latitude=38.72&longitude=-9.14` |

Validate that location names are non-empty and that latitude and longitude are valid numbers in their geographic ranges. Return consistent JSON errors with an appropriate HTTP status when input is invalid or an upstream API is unavailable. Avoid returning a successful-looking empty forecast when a provider request fails.

Check the Open-Meteo documentation during implementation for current parameter names, units, response fields, attribution requirements, and usage terms. Request only the fields needed by the interface.

## 7. Data and interface considerations

- Use the selected location's timezone for display and daily boundaries.
- Be explicit about units at API and UI boundaries; convert temperatures for display rather than mixing units in calculations.
- Treat provider fields as potentially absent and represent unavailable measurements clearly.
- Map provider weather codes to a single application-level condition model and icon mapping.
- Keep user preferences and saved locations in `localStorage`; do not store API credentials there.
- Design loading, empty-results, invalid-input, and upstream-error states alongside the happy path.
- Make charts readable on small screens and provide text labels or summaries in addition to color.

## 8. Testing strategy

Start with tests that verify behavior and edge cases:

### Backend

- Valid location search returns normalized location results.
- Missing or invalid search values are rejected.
- Valid coordinates return the expected weather response shape.
- Invalid coordinates are rejected.
- Upstream failures become explicit API errors.

The backend suite now also verifies that overlong location searches are rejected and that provider HTTP failures produce 502 gateway responses.

Mock external API calls in automated tests so the suite is deterministic and does not depend on network availability.

### Frontend

- Search results can be displayed and selected.
- Loading, no-results, and error states are understandable.
- Selecting a location requests and displays its weather.
- Temperature units and saved locations reflect the user's preferences.

Prefer tests of observable behavior over tests that merely assert implementation details.

## 9. CI/CD learning guide

CI/CD means different, connected practices:

- **Continuous Integration (CI):** automatically verify proposed changes, typically on pushes and pull requests.
- **Continuous Delivery:** keep changes in a deployable state and make release steps repeatable; production release may still require approval.
- **Continuous Deployment:** automatically release every change that passes the required checks.

Implement the pipeline in small, explainable stages:

### Current pipeline, step by step

```text
Pull request or push to any branch
    └── CI: install → test → type-check → lint → build

Push to main or manual dispatch
    └── Pages: install → repeat checks → build frontend
        → upload client/dist → deploy to GitHub Pages
```

#### CI workflow

The [CI workflow](../.github/workflows/ci.yml) runs for every push and pull request:

1. GitHub starts an Ubuntu runner and checks out the commit.
2. It installs Node.js 22 and enables npm's dependency cache.
3. `npm ci` installs the exact versions from `package-lock.json`.
4. `npm test` runs the backend tests.
5. `npm run typecheck` checks the client TypeScript.
6. `npm run lint` runs ESLint.
7. `npm run build` type-checks and builds the frontend into `client/dist`.

If a step fails, the workflow fails and later steps in that job do not run. Fix the issue locally, push the change, and inspect the new run under the repository's **Actions** tab.

#### GitHub Pages deployment workflow

The [Pages workflow](../.github/workflows/pages.yml) starts on pushes to `main` and can also be started manually:

1. The build job checks out the commit, installs Node.js 22, and runs `npm ci`.
2. It reruns the tests, type-check, lint, and frontend build. These checks are repeated here so deployment is gated by this workflow's own successful build.
3. `actions/configure-pages` prepares the GitHub Pages deployment.
4. `actions/upload-pages-artifact` uploads `client/dist`.
5. Only after the build job succeeds, the deploy job runs `actions/deploy-pages` in the `github-pages` environment.
6. The successful run displays the published page URL.

To start a deployment manually, open **Actions → Deploy to GitHub Pages → Run workflow**, select `main`, and start the run. The repository's Pages source must first be set to **GitHub Actions** in **Settings → Pages → Build and deployment**. To verify a deployment, open the newest Pages workflow run and confirm both **build** and **deploy** succeeded, then open its deployment URL.

The Pages workflow publishes only the static frontend; it does not deploy the Express API. The current client requests weather and geocoding data directly from Open-Meteo.

### Stage 1 — Establish reproducible local checks

Create and document install, test, lint, type-check, and build commands. Run the same commands locally and in CI. Commit lockfiles so CI installs reproducibly.

### Stage 2 — Verify pull-request CI

The configured CI workflow is triggered by pull requests and pushes. A useful workflow should:

1. Check out the repository.
2. Set up a supported Node.js version.
3. Install dependencies using the package manager's lockfile-based command.
4. Run the available automated tests. This project currently has backend tests; frontend tests are not configured yet.
5. Run ESLint and TypeScript checks.
6. Build the production frontend.

Keep required checks fast and deterministic. Do not put deployment credentials in source files or print secrets in logs.

### Stage 3 — Add container checks

Add Dockerfiles after the application can build locally. Build the images in CI, then verify the container starts and responds to its health endpoint. Use Docker Compose for a repeatable local frontend/backend setup if it helps development.

### Stage 4 — Deploy safely

Deploy the backend and frontend separately. Configure service URLs and any required credentials in the hosting providers' environment settings or GitHub Actions secrets. Use separate preview/staging and production environments where practical. Restrict production deployment permissions and require approval if that fits the release process.

Before the first deployment, set the repository's Pages source to **GitHub Actions** in **Settings → Pages → Build and deployment**. The current [Pages workflow](../.github/workflows/pages.yml) runs on pushes to `main` and manual dispatch. It reruns the project checks, builds the frontend, and deploys `client/dist` to GitHub Pages. The frontend currently requests weather and geocoding data directly from Open-Meteo, so this static deployment does not host or require the Express API.

If `Configure Pages` fails with `Get Pages site` returning 404, verify that the Pages source is saved as **GitHub Actions** and retry the workflow.

### Stage 5 — Monitor and protect the main branch

- Add a health check for the deployed backend and a basic frontend availability check.
- Review deployment logs and define how to roll back a bad release.
- Configure branch protection so pull requests require the CI checks to pass.
- Periodically verify that checks, secrets, and deployment permissions still match the intended workflow.

### Suggested workflow events

- Pull request: run tests, lint, type-check, build, and (later) image build.
- Push to the default branch: run the same checks; deploy to staging or production only after checks pass.
- Manual release: optionally support an approved workflow dispatch for controlled releases.

The configured workflows assume the current repository layout, package scripts, and `main` deployment branch. Recheck those assumptions when changing the build or hosting setup.

## 10. Suggested implementation milestones

1. **Scaffold:** complete — frontend, backend, setup commands, and health endpoint.
2. **Location search:** complete — geocoding through the backend and selectable search results.
3. **Weather dashboard:** complete — current conditions for selected coordinates.
4. **Forecasts:** complete — hourly and seven-day forecast views.
5. **Preferences and analytics:** complete — unit/theme preferences, saved places, recent searches, and forecast charts are implemented.
6. **Quality gates:** initial — backend tests, lint, type-check, build, and pull-request CI are configured; broaden test coverage next.
7. **Containers and backend delivery:** future — add Docker, independent backend hosting, health checks, and branch protection; the static frontend already deploys to GitHub Pages.

Keep each milestone small enough to validate before moving on. For a CI/CD learning project, first make checks pass locally, then reproduce them in CI, and only then automate deployment.

## 11. Definition of done

A release can be considered ready when:

- Users can search, select a location, and view the supported weather data.
- Core flows work at mobile and desktop widths and expose clear loading and error states.
- Tests, linting, type checks, and production builds pass in CI.
- External API errors and invalid user input are handled explicitly.
- Deployment configuration is documented, health checks pass, and secrets are managed outside source control.
- The README contains accurate setup and operational instructions for the implemented application.

## 12. Useful implementation references

- [Open-Meteo documentation](https://open-meteo.com/en/docs)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [GitHub Actions documentation](https://docs.github.com/en/actions)
- [Docker documentation](https://docs.docker.com/)
- [Vitest documentation](https://vitest.dev/)
