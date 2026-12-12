# TraceLite

TraceLite is a lightweight API monitoring application for developers. It collects request counts, response times, and HTTP errors from instrumented Express applications and presents project-scoped overview, analytics, and error views.

## Architecture

- **Frontend**: React and Vite application with authenticated dashboard routes, project management, analytics charts, errors, integration instructions, and account settings.
- **Backend**: Express API with JWT account authentication, owner-scoped projects, API-key metric ingestion, and MongoDB-backed analytics.
- **SDK**: Local CommonJS Express middleware at `SDK/expressMonitor.js`. The SDK submits metrics to the backend with the project's `x-api-key`.
- **Demo server**: Express application with sample routes, instrumented by the local SDK.
- **Database**: MongoDB accessed through Mongoose.

## Technology

React, Vite, React Router, Axios, Recharts, Lucide React, plain CSS, Node.js, Express, Mongoose, MongoDB, JWT, and the local Express monitoring middleware.

## Project structure

```text
APITrace/
├── Backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Authentication, project, metric, analytics handlers
│   ├── middleware/      # JWT auth, API key validation, error handling
│   ├── models/          # User, Project, Metric
│   ├── routes/          # HTTP API routes
│   ├── services/        # Analytics queries
│   ├── test/            # Isolated end-to-end verification
│   ├── utils/           # API key generation
│   ├── app.js
│   └── server.js
├── Frontend/
│   └── src/             # React app, pages, components, context and services
├── SDK/
│   └── expressMonitor.js
└── demo-server/
    └── index.js
```

## Prerequisites

- A supported Node.js version with built-in `fetch` (Node.js 18 or later).
- MongoDB for backend API use.
- npm.

Install dependencies from the repository root:

```bash
npm.cmd --prefix Backend install
npm.cmd --prefix Frontend install
npm.cmd --prefix demo-server install
```

The SDK file currently has no separate dependencies to install.

## Environment configuration

Create `Backend/.env` with values for your own environment:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/tracelite
JWT_SECRET=replace_with_a_long_random_secret
```

The frontend optionally reads its backend origin from `Frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

For the demo application, create `demo-server/.env`:

```dotenv
PORT=3001
TRACE_LITE_API_KEY=your_project_api_key
TRACE_LITE_INGESTION_URL=http://localhost:5000/api/metrics/ingest
```

Use your actual API key and deployed backend URL outside local development. Do not commit `.env` files, API keys, passwords, database credentials, or JWT secrets. Keep project API keys secret. They are returned only during project creation or regeneration; the backend stores only a SHA-256 hash and cannot return an old raw key.

## Run TraceLite locally

Start MongoDB, then start the backend:

```bash
npm.cmd --prefix Backend run dev
```

Start the frontend in another terminal:

```bash
npm.cmd --prefix Frontend run dev
```

The Vite development server prints its local URL. The backend defaults to port `5000` and provides `GET /api/health`.

## Run the demo server

Create a TraceLite project in the dashboard and copy its one-time API key into `demo-server/.env`. With the backend and MongoDB running, start the demo:

```bash
npm.cmd --prefix demo-server run dev
```

The demo defaults to port `3001` and includes:

- `GET /api/users`
- `GET /api/users/:id`
- `POST /api/users`
- `GET /api/slow`
- `GET /api/error`

Requests handled by the monitoring middleware are sent asynchronously to the configured TraceLite ingestion endpoint. The middleware must be installed before application routes.

## Integrate the available local SDK file

The SDK is currently provided as a local file, not as a published npm package. Copy `SDK/expressMonitor.js` from this project into your Express application, for example:

```text
my-express-app/
├── SDK/
│   └── expressMonitor.js
├── server.js
└── .env
```

Configure the project key and the deployed TraceLite backend ingestion URL in the Express application's `.env`:

```dotenv
TRACE_LITE_API_KEY=your_project_api_key
TRACE_LITE_INGESTION_URL=https://your-tracelite-backend.com/api/metrics/ingest
```

For a local TraceLite backend, the ingestion URL is:

```dotenv
TRACE_LITE_INGESTION_URL=http://localhost:5000/api/metrics/ingest
```

Install `express` and `dotenv` in the Express application if they are not already dependencies, then register the middleware before routes:

```js
require('dotenv').config();

const express = require('express');
const { monitor } = require('./SDK/expressMonitor');

const app = express();

app.use(express.json());
app.use(
  monitor({
    apiKey: process.env.TRACE_LITE_API_KEY,
    ingestionUrl: process.env.TRACE_LITE_INGESTION_URL
  })
);

// Register application routes after the TraceLite middleware.

app.listen(3000, () => {
  console.log('Application running on port 3000');
});
```

The `monitor` middleware observes Express routes and asynchronously reports method, route template, status code, response time, and timestamp. Only requests handled after the middleware is registered and successfully reported to the backend appear in TraceLite. A reporting/network failure does not alter the original response; the current SDK intentionally suppresses reporting failures.

### npm installation (coming soon)

The TraceLite npm package has not been published. `npm install tracelite-sdk` and `require('tracelite-sdk')` are planned examples only; package naming and installation details may change before release. Use the local SDK file above for now.

## API overview

Backend API defaults to `http://localhost:5000`. Authenticated project and analytics calls use `Authorization: Bearer <JWT>`. Metric ingestion uses `x-api-key: <project API key>`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Backend health response |
| `POST` | `/api/auth/register` | Register with name, email, and password |
| `POST` | `/api/auth/login` | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | Get the authenticated user's account |
| `GET`, `POST` | `/api/projects` | List owned projects or create a project |
| `GET`, `DELETE` | `/api/projects/:id` | Read or delete an owned project |
| `POST` | `/api/projects/:id/regenerate-key` | Replace a project's API key |
| `POST` | `/api/metrics/ingest` | Ingest a metric using a project API key |
| `GET` | `/api/analytics/:projectId/overview` | Project request summary |
| `GET` | `/api/analytics/:projectId/endpoints` | Endpoint/method aggregates |
| `GET` | `/api/analytics/:projectId/errors?page=1&limit=20` | Paginated failed requests |
| `GET` | `/api/analytics/:projectId/timeline?period=24h` | Request timeline for `24h`, `7d`, or `30d` |

Registration requires a password of at least eight characters. Metric ingestion validates method, endpoint, HTTP status code, non-negative response time, and optional ISO timestamp. Project and analytics access is scoped to the authenticated owner. API keys are project-specific.

## Verification

List backend scripts:

```bash
npm.cmd --prefix Backend run
```

Run the isolated API/SDK verification harness:

```bash
node Backend\test\verify-e2e.js
```

It runs SDK-only checks without MongoDB. Full API, database, and demo-server checks run only if `Backend/.env` (or the process environment) points to a loopback MongoDB URI; they use a randomly named disposable database and drop it after execution. It will refuse remote MongoDB targets. The existing backend and demo-server `test` scripts are placeholders, not real test suites.

Run frontend quality checks:

```bash
npm.cmd --prefix Frontend run lint
npm.cmd --prefix Frontend run build
```

## Current limitations

- The SDK is a local CommonJS file; the npm package has not been published.
- Deployment URLs, hosting, and production configuration are environment-specific and are not provided here.
- The SDK records routed requests with an Express route template; requests without a matched route template are not recorded.
- SDK reporting is asynchronous and reporting failures are intentionally swallowed so they do not break application responses. Check backend reachability and credentials if metrics do not appear.
- Project deletion removes the project document but does not cascade-delete its metrics. Analytics endpoints still require an existing owned project, so retained metrics are not available through that deleted project's analytics routes.
- Error analytics return a combined paginated total and do not provide global 4xx/5xx totals or server-side method filters.
- No browser automation suite is currently configured. Frontend behavior must also be manually checked in a browser.
