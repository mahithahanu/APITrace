# TraceLite – Lightweight API Monitoring Platform

TraceLite is a lightweight API monitoring platform that helps developers monitor HTTP requests from their Express applications. It collects request counts, response times, HTTP status codes and errors through a custom Express middleware SDK and presents the information through a project-based analytics dashboard.

Developers can create monitoring projects, integrate the TraceLite SDK into their applications and monitor API performance from a centralized dashboard.

## Live Demo

- **Frontend:** https://api-trace-nine.vercel.app
- **Backend:** https://tracelite-backend-lecd.onrender.com
- **Backend Health Check:** https://tracelite-backend-lecd.onrender.com/api/health
- **GitHub Repository:** [Add your public repository URL]

## Features

### Authentication and Project Management
- User registration and login with JWT authentication.
- Create and manage multiple monitoring projects.
- Generate project-specific API keys.
- Regenerate API keys when required.
- Project-specific access control.

### API Monitoring SDK
- Express middleware for integrating TraceLite into external applications.
- Captures HTTP method, route template, status code, response time and timestamp.
- Sends monitoring metrics asynchronously to the TraceLite backend.
- Supports monitoring successful and failed API requests.
- Reporting failures do not interfere with the original application response.

### Analytics Dashboard
- Project-level request overview.
- Endpoint and HTTP method analytics.
- API error tracking with pagination.
- Request timeline for different time periods.
- Recent API activity.
- Project-specific analytics.

### Security
- JWT-based authentication.
- Project ownership validation.
- Project-specific API key authentication for metric ingestion.
- API keys are stored as SHA-256 hashes in the database.
- Sensitive request headers and credentials are not included in monitoring metrics.

## Application Architecture

TraceLite follows a client-server architecture with a separate SDK that integrates with external Express applications.

```text
        External Express Application
                    |
                    v
          TraceLite Express SDK
                    |
                    v
          TraceLite Backend API
                    |
             API Key Validation
                    |
                    v
               MongoDB
                    |
                    v
           Analytics APIs
                    |
                    v
           React Dashboard
```

### Main Components

**Frontend**
- React application built with Vite.
- Authenticated dashboard and project management.
- Analytics charts, endpoint information and error views.
- Axios for backend API communication.

**Backend**
- Node.js and Express REST APIs.
- JWT-based user authentication.
- Project management and API key generation.
- Metric ingestion and analytics processing.
- MongoDB integration using Mongoose.

**SDK**
- Local Express monitoring middleware.
- Captures request metrics from integrated Express applications.
- Sends metrics to the TraceLite ingestion API using a project API key.

**Database**
- MongoDB stores users, projects and API metrics.

## Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React, Vite, React Router |
| Styling | CSS |
| Charts | Recharts |
| HTTP Client | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| Security | API key hashing, bcrypt |
| SDK | Custom Express middleware |
| Testing | Postman, Node.js verification scripts |
| Version Control | Git, GitHub |
| Deployment | Render, Vercel |

## Project Structure

```text
APITrace/
├── Backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Authentication and validation
│   ├── models/          # Mongoose models
│   ├── routes/          # Backend API routes
│   ├── services/        # Analytics services
│   ├── test/            # Verification scripts
│   ├── utils/           # Utility functions
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   └── services/
│   └── package.json
│
├── SDK/
│   └── expressMonitor.js
│
└── demo-server/
    ├── index.js
    └── package.json
```

## Setup and Installation

### Prerequisites

- Node.js 18 or later.
- npm.
- MongoDB local installation or MongoDB Atlas account.
- Git.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd APITrace
```

### 2. Install Dependencies

```bash
npm --prefix Backend install
npm --prefix Frontend install
npm --prefix demo-server install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `Backend` folder.

```env
PORT=5000
DBPASSWORD = WSbndVuttixQgJqw
MONGODB_URI=mongodb+srv://chikkalamahitha40319:WSbndVuttixQgJqw@cluster0.bq4xn.mongodb.net/ApiTrace
JWT_SECRET=XpETDdaGLzRZhTPGnZiBbdQfszwhDDGq
```

Use your own MongoDB connection string and a strong JWT secret.

### 4. Configure Frontend Environment Variables

Create a `.env` file inside the `Frontend` folder.

```env
VITE_API_BASE_URL=https://tracelite-backend-lecd.onrender.com/api
```

For production, configure the frontend environment variable with the deployed backend API URL.

### 5. Start the Backend

```bash
npm --prefix Backend run dev
```

The backend runs on port 5000 by default.

### 6. Start the Frontend

Open another terminal:

```bash
npm --prefix Frontend run dev
```

Open the local URL printed by Vite.

## Running the Demo Application

The repository includes a separate Express demo server for generating sample API traffic.

Create a `.env` file inside `demo-server`:

```env
PORT=5001
TRACE_LITE_API_KEY=tl_live_78443a3e22c589904eb9df07c7136f3c8f8373733389de8cd6279a989c1ee57b
TRACE_LITE_INGESTION_URL=http://localhost:5000/api/metrics/ingest
```

Create a monitoring project in TraceLite and use the generated project API key.

Start the demo server:

```bash
npm --prefix demo-server run dev
```

The demo application includes sample endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/users` | Retrieve users |
| GET | `/api/users/:id` | Retrieve a user |
| POST | `/api/users` | Create a user |
| GET | `/api/slow` | Simulate a slow API response |
| GET | `/api/error` | Simulate an API error |

Make requests to these endpoints and check the TraceLite dashboard for the recorded metrics.

## Integrating the SDK into an External Express Application

The TraceLite SDK is currently provided as a local JavaScript file and has not yet been published as an npm package.

Copy `SDK/expressMonitor.js` into your Express application.

Example project structure:

```text
my-express-app/
├── SDK/
│   └── expressMonitor.js
├── server.js
└── .env
```

Configure the environment variables:

```env
TRACE_LITE_API_KEY=your_project_api_key
TRACE_LITE_INGESTION_URL=https://tracelite-backend-lecd.onrender.com/api/metrics/ingest
```

For the CommonJS version of the SDK, register the middleware before your application routes:

```javascript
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

// Register application routes after the middleware.

app.listen(3000, () => {
  console.log('Application running on port 3000');
});
```

The middleware captures requests handled by registered Express routes and asynchronously reports their metrics to TraceLite.

Only requests passing through the middleware and successfully reported to the backend appear in the dashboard.

**Note:** The SDK is not currently available through `npm install tracelite-sdk`. Use the local SDK file for integration.

## API Overview

The backend exposes the following APIs:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Retrieve authenticated user |
| GET, POST | `/api/projects` | List and create projects |
| GET, DELETE | `/api/projects/:id` | Retrieve and delete projects |
| POST | `/api/projects/:id/regenerate-key` | Regenerate project API key |
| POST | `/api/metrics/ingest` | Receive SDK metrics |
| GET | `/api/analytics/:projectId/overview` | Project overview |
| GET | `/api/analytics/:projectId/endpoints` | Endpoint analytics |
| GET | `/api/analytics/:projectId/errors` | Paginated API errors |
| GET | `/api/analytics/:projectId/timeline` | Request timeline |

Authenticated project and analytics APIs require a JWT access token. Metric ingestion requires the project's API key through the `x-api-key` header.

## Testing and Verification

The application was developed and verified using the following approaches:

- Tested authentication and project management APIs using Postman.
- Checked database connectivity and data persistence.
- Integrated the SDK into an external Express application.
- Generated successful and failed API requests to verify metric reporting.
- Used browser developer tools and server logs to debug integration issues.
- Ran frontend lint and production build checks.
- Used the Node.js verification script for SDK and supported backend checks.

Run the available checks:

```bash
node Backend/test/verify-e2e.js
```

```bash
npm --prefix Frontend run lint
npm --prefix Frontend run build
```

The verification script supports isolated SDK checks. Database-dependent checks require the configured local test database, as described in the script.

Screenshots and Demonstration

1. Login and registration page.

  <img width="880" height="405" alt="image" src="https://github.com/user-attachments/assets/97236829-be5a-4056-a7c8-0bb6c76e6b82" />

2. Main dashboard showing API request statistics.
   <img width="920" height="403" alt="image" src="https://github.com/user-attachments/assets/58682647-a697-4e05-bdce-820237fc1296" />

3. Project management page.
   <img width="930" height="389" alt="image" src="https://github.com/user-attachments/assets/310379ce-8314-497a-bd29-ab1247adfdd7" />

4. Endpoint analytics.
   <img width="921" height="388" alt="image" src="https://github.com/user-attachments/assets/bf81d97c-b575-42d8-ba1d-4c4e0df7c278" />

5. API error monitoring.
    <img width="930" height="403" alt="image" src="https://github.com/user-attachments/assets/dc797d33-f988-4ea9-a05c-7ed5fb3382d8" />

6. Recent API activity.
    <img width="722" height="196" alt="image" src="https://github.com/user-attachments/assets/e8cccaf7-9a9a-4916-b600-ee90c1a38a2c" />

## AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of TraceLite. It helped with understanding the application structure, implementing features, generating and improving code, debugging integration issues and supporting testing.

I reviewed the suggested code changes, made implementation decisions and independently verified functionality using Postman, database checks, browser developer tools and build commands.

### Specific Development Activities

**1. Backend API and Project Management Development**

- Used Code0 to assist with implementing authentication and project management APIs.
- It helped structure controllers, routes and backend logic.
- Independently verified registration, login, project creation, listing and other project operations using Postman.
- **Outcome:** Implemented the core authentication and project management functionality.

**2. MongoDB Integration**

- Used Code0 to assist with Mongoose model development and database integration.
- It helped identify and resolve database configuration and connection issues.
- Independently checked database connectivity and verified API operations and stored records.
- **Outcome:** Integrated MongoDB for users, projects and monitoring metrics.

**3. SDK Development and External Application Integration**

- Used Code0 to assist with developing the Express monitoring middleware and connecting it to the metric ingestion API.
- It helped debug environment configuration and integration issues in an independent MERN e-commerce application.
- Independently generated API requests and checked whether successful and failed requests were reported to TraceLite.
- **Outcome:** Implemented the workflow for monitoring APIs in an external Express application.

**4. Frontend Dashboard and Analytics**

- Used Code0 to assist with React components, dashboard features and API integration.
- It helped connect frontend pages to the backend analytics endpoints.
- Independently checked API responses and verified dashboard data against backend results.
- **Outcome:** Developed the monitoring dashboard and analytics views.

**5. Debugging, Refactoring and Testing**

- Used Code0 to assist with diagnosing frontend and backend errors, improving code organization and resolving integration issues.
- Independently inspected browser console output, server logs and Postman responses, and ran available lint and build checks.
- **Outcome:** Improved application reliability and resolved development and integration issues.

## Current Limitations

- The SDK is provided as a local JavaScript file and is not yet published as an npm package.
- The SDK currently supports Express applications.
- Requests without a matched Express route template are not recorded.
- SDK reporting is asynchronous, and reporting failures are intentionally suppressed so they do not affect the original application response.
- Advanced alerting integrations and broader monitoring capabilities are not currently included.

## Security Notes

- Never commit `.env` files or production secrets.
- Do not share project API keys, database credentials or JWT secrets.
- Keep project API keys private.
- Configure production environment variables through the hosting provider.
