# FieldPulse — Urban Animal Monitoring

FieldPulse is a map-first urban animal monitoring prototype for exploring ward-level sample data, citizen dog-pack reports, Animal Birth Control (ABC) capture/release audits, cattle hazard locations, and illustrative outbreak clusters across the Bhubaneswar–Cuttack monitoring area.

The application includes a React + Vite frontend, a Node.js HTTP API, and a local SQLite database. The Map View is the starting screen so the GIS workspace is immediately available when the app opens.

> **Important data notice**  
> This project currently uses the sample records supplied with the project. They are not live municipal records, an official animal census, or verified BMC/CMC operational data. The supplied ward geometries are four-point rectangular demonstration extents, not authoritative municipal ward boundaries. Treat all map overlays, counts, risk labels, and reports as illustrative until they are replaced or verified using official data.

## What the application includes

### Map-first GIS workspace

- Light Gray (CARTO) basemap and OpenStreetMap Streets basemap options.
- Focus controls for BMC, Twin-City, Ward 23, and CMC.
- Ward polygons coloured by the supplied risk category or fallback coverage thresholds.
- Ward labels and selection highlighting.
- Citizen dog-pack sighting markers.
- ABC capture-to-release routes with a distance status.
- Cattle hazard markers.
- DBSCAN-style outbreak circles when cluster records are present.
- Layer visibility controls, map zoom, map reset/fit-to-wards, and map location picking.
- Side panels for priority wards, ABC distance audits, and recent field activity.
- A GeoLogger form for citizen sightings and ABC capture/release records.

### Other application sections

- **Dashboard:** summary metrics, map preview, priority wards, recent reports, and ward-level visual summaries.
- **Ward Management:** searchable ward records with sample dog counts, coverage, dose estimates, and risk classification.
- **Reports:** citizen sightings, report search, new report action, and CSV export.
- **ABC Compliance:** capture/release audit records and distance flags.
- **Cattle Monitoring:** supplied cattle hazard locations.
- **Alerts:** high-risk ward, ABC distance, and outbreak indicators.
- **Settings:** API/storage status, refresh, and sample-data reset.
- **About:** project scope and data notes.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite 6 |
| GIS | Leaflet 1.9 |
| Icons | lucide-react |
| Backend | Node.js built-in HTTP server |
| Database | SQLite via Node's built-in `node:sqlite` module |
| Styling | CSS, Tailwind configuration, PostCSS |
| Tests | Node.js built-in test runner |

## Requirements

- **Node.js 22.5.0 or newer**. The backend uses `node:sqlite` and `DatabaseSync`.
- npm, which is included with Node.js.
- An internet connection for CARTO/OSM map tiles. The app itself and its sample database run locally.
- A modern browser such as Chrome, Edge, or Firefox.

Check your installed versions:

```bash
node -v
npm -v
```

If Node.js is older than 22.5.0, install a newer version from [nodejs.org](https://nodejs.org/) and restart your terminal.

## Run locally on Windows

1. Download and extract the project ZIP.
2. Open the extracted `urban-animal-monitoring-frontend` folder in VS Code. Make sure this is the folder containing `package.json`.
3. Open **Terminal → New Terminal** in VS Code.
4. Install the dependencies:

```bash
npm install
```

5. Start the frontend and API together:

```bash
npm run dev
```

6. Open the Vite address shown in the terminal. It is usually:

[http://localhost:5173](http://localhost:5173)

The API runs on port `5000` by default. Keep the terminal open while using the app. Press `Ctrl+C` in that terminal to stop both development processes.

### Check the API

Open this address in a browser:

[http://localhost:5000/api/health](http://localhost:5000/api/health)

A healthy local API responds with JSON containing `ok: true`, the service name, and `SQLite` as its storage type.

The dashboard data endpoint is:

[http://localhost:5000/api/dashboard](http://localhost:5000/api/dashboard)

It returns the current wards, citizen reports, ABC reports, cattle locations, and outbreak clusters.

## Run the frontend and backend separately

For debugging, the services can be started in separate terminals from the project root.

**Terminal 1 — API:**

```bash
npm run dev:api
```

**Terminal 2 — Vite frontend:**

```bash
npm run dev:web
```

The Vite development server proxies `/api` requests to the API port configured by `API_PORT` (default `5000`).

## Build and run the production version locally

After installing dependencies, create the frontend production build:

```bash
npm run build
```

Then start the Node server:

```bash
npm start
```

Open [http://localhost:5000](http://localhost:5000). The Node server serves the built frontend from `dist` and handles the API routes.

## Environment configuration

The project includes `.env.example`. To customise settings, copy it to `.env` in the project root.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Command Prompt:

```cmd
copy .env.example .env
```

Available variables:

| Variable | Default | Description |
|---|---:|---|
| `API_PORT` | `5000` | Port used by the Node API server and Vite proxy. |
| `DB_PATH` | `data/fieldpulse.sqlite` | Location of the local SQLite database file. |
| `CORS_ORIGIN` | `*` | CORS origin for separately hosted frontend/API setups. Keep restrictive in a deployed environment. |
| `VITE_USE_API` | `true` | Use the Node API by default. Set to `false` to use browser-local demo storage. |
| `VITE_API_BASE_URL` | empty | Optional absolute API base URL if the frontend and API are hosted separately. |

Restart the development server after changing environment variables. `VITE_*` values are read by Vite when it starts/builds.

### Browser-only demo mode

To run the frontend without the SQLite API, set this in `.env`:

```env
VITE_USE_API=false
```

Then restart Vite. This mode stores demo changes in the browser's local storage, so the data is local to that browser profile and is not shared with other users or devices.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check API and SQLite status. |
| `GET` | `/api/dashboard` | Read wards, citizen reports, ABC audits, cattle hazards, and clusters. |
| `POST` | `/api/report/citizen` | Submit a citizen dog-pack sighting. |
| `POST` | `/api/report/abc` | Submit capture/release coordinates and calculate the distance. |
| `POST` | `/api/simulate-surge` | Add a demonstration outbreak cluster near Jagamara. |
| `POST` | `/api/reset-demo` | Delete locally added records and restore the supplied sample dataset. |
| `GET` | `/api/export/reports.csv` | Download citizen and ABC records as CSV. |

### Citizen report example

`POST /api/report/citizen`

```json
{
  "lat": 20.2512,
  "lng": 85.8005,
  "count": 6,
  "notes": "Near the main gate"
}
```

The API checks latitude/longitude ranges and requires a whole-number count from 1 to 5,000. Sightings within 100 metres of an existing citizen report are merged into that report. The merged dog count uses the larger of the existing and newly submitted counts; notes are combined.

### ABC audit example

`POST /api/report/abc`

```json
{
  "captureLat": 20.25,
  "captureLng": 85.7995,
  "releaseLat": 20.25432,
  "releaseLng": 85.7995
}
```

The server calculates the straight-line capture-to-release distance using the Haversine formula. Distances greater than 200 metres are flagged for review. This 200 m value is the threshold configured in this prototype and is not, by itself, a legal determination. Confirm current rules and their interpretation with the appropriate authority before operational use.

## Data and database

- `data/gisMockData.json` is the backend seed dataset.
- `src/data/gisMockData.json` is the frontend sample dataset used by browser-only demo mode.
- `data/fieldpulse.sqlite` is created automatically when the API starts. The `data/` folder is created if it does not exist.
- Citizen reports and ABC audits are stored in SQLite when API mode is enabled.
- The database is seeded from the JSON sample data when the wards table is empty.
- The reset action restores the original sample records and removes locally submitted test records.

If you edit sample data, keep the frontend and backend copies of `gisMockData.json` aligned. Existing SQLite records are not automatically overwritten just because the JSON file changes; use the reset action when you intentionally want to reload the seed data.

## Run tests

From the project root:

```bash
npm test
```

The API tests cover:

- API health response.
- Seeded dashboard data.
- Citizen report merging within 100 metres and max-count behaviour.
- ABC distance calculation and flags above 200 metres.
- Coordinate validation.
- Resetting the demo database.
- CSV report export.
- SQLite persistence after closing and reopening the database.

The project test suite was run against this package and all 8 tests passed in the build environment. Node may print an experimental-feature warning for `node:sqlite`; this is expected for the Node version used by this project.

## Project structure

```text
urban-animal-monitoring-frontend/
├── data/
│   └── gisMockData.json       # Backend seed dataset
├── docs/
│   └── reference-dashboard.webp
├── scripts/
│   └── dev.mjs                # Starts API and Vite together
├── server/
│   ├── app.js                 # HTTP routes and static-file server
│   ├── db.js                  # SQLite schema, seed, and queries
│   └── index.js               # API server entry point
├── src/
│   ├── api/
│   │   └── client.js          # Frontend API/demo-mode adapter
│   ├── components/
│   │   ├── GeoLoggerModal.jsx # Citizen and ABC report form
│   │   ├── GisMap.jsx         # Leaflet GIS map and layers
│   │   ├── MapWorkspace.jsx  # Map-first workspace and side panels
│   │   ├── gisMap.css
│   │   └── mapWorkspace.css
│   ├── data/
│   │   └── gisMockData.json   # Browser demo seed data
│   ├── App.jsx                # Navigation and application sections
│   ├── index.css              # Main application styling
│   └── main.jsx               # React entry point
├── tests/
│   └── api.test.js            # Node test-runner API tests
├── .env.example
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

## Known limitations and before-deployment checklist

This is a local full-stack prototype. Before using it for official municipal operations or exposing it to the public internet:

1. Replace the rectangular demonstration ward extents with authoritative BMC/CMC ward boundary GeoJSON or shapefile data, correctly projected and verified.
2. Replace sample animal, coverage, cattle, and report records with validated data from approved sources.
3. Add authentication, role-based permissions, and an auditable user/action history.
4. Configure HTTPS, restrictive CORS, rate limits, secure hosting, backups, monitoring, and a data-retention policy.
5. Review the ABC workflow and legal thresholds with the responsible authority.
6. Confirm map-tile provider terms, attribution requirements, usage limits, and availability for the intended deployment.

Do not use the included sample data or illustrative ward geometry to make enforcement, resource-allocation, public-safety, or animal-health decisions.

## Map attribution

The map uses CARTO Light tiles and OpenStreetMap tiles depending on the selected basemap. Map attribution is displayed in the map interface. An internet connection is required to load these external tiles.

---

**FieldPulse — Urban Animal Monitoring**  
Local development prototype · Map-first GIS workspace · Sample data only
