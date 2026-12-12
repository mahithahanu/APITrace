const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

const backendRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(backendRoot, '..');
const environmentPath = path.join(backendRoot, '.env');
const fileEnvironment = dotenv.config({ path: environmentPath, quiet: true }).parsed || {};
const configuredMongoUri = process.env.MONGODB_URI || fileEnvironment.MONGODB_URI;

function isLoopbackMongoUri(uri) {
  if (!uri) return false;
  try {
    const parsed = new URL(uri);
    const hosts = parsed.host.split(',').map((authority) => {
      const host = authority.trim();
      return (host.startsWith('[') ? host.slice(1, host.indexOf(']')) : host.split(':')[0]).toLowerCase();
    });
    return ['mongodb:', 'mongodb+srv:'].includes(parsed.protocol)
      && hosts.length > 0
      && hosts.every((host) => ['localhost', '127.0.0.1', '::1'].includes(host));
  } catch {
    return false;
  }
}

const localMongoConfigured = isLoopbackMongoUri(configuredMongoUri);
const jwtSecret = crypto.randomBytes(32).toString('hex');
let demoPort;

function awaitFreePort() {
  const net = require('node:net');
  return new Promise((resolve, reject) => {
    const listener = net.createServer();
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', () => {
      const { port } = listener.address();
      listener.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

function endpoint(baseUrl, route) {
  return new URL(route, baseUrl).toString();
}

async function request(baseUrl, route, { method = 'GET', token, apiKey, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (apiKey) headers['x-api-key'] = apiKey;
  if (body !== undefined) headers['content-type'] = 'application/json';
  return fetch(endpoint(baseUrl, route), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readJson(response) {
  const contentType = response.headers.get('content-type') || '';
  assert.ok(contentType.includes('application/json'), `Expected JSON response, got ${contentType || 'no content type'}`);
  return response.json();
}

async function waitForMetric(baseUrl, token, projectId, predicate) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const response = await request(baseUrl, `/api/analytics/${projectId}/endpoints`, { token });
    if (response.ok) {
      const data = await readJson(response);
      const match = data.endpoints.find(predicate);
      if (match) return match;
    }
    await delay(100);
  }
  assert.fail('Timed out waiting for the demo SDK metric to appear');
}

async function verifySdkConfiguration(monitor) {
  const validApiKey = `tl_live_${crypto.randomBytes(32).toString('hex')}`;
  assert.throws(() => monitor(), /TraceLite API key/);
  assert.throws(() => monitor({ apiKey: 'invalid', ingestionUrl: 'http://localhost:5000/api/metrics/ingest' }), /TraceLite API key/);
  assert.throws(() => monitor({ apiKey: validApiKey, ingestionUrl: '' }), /ingestionUrl/);
  assert.throws(() => monitor({ apiKey: validApiKey, ingestionUrl: 'not-a-url' }), /valid HTTP or HTTPS URL/);
  assert.throws(() => monitor({ apiKey: validApiKey, ingestionUrl: 'file:///tmp/ingest' }), /HTTP or HTTPS/);
}

async function verifySdkMiddleware(monitor, apiKey) {
  const { EventEmitter } = require('node:events');
  const originalFetch = global.fetch;
  const reported = [];

  try {
    global.fetch = async (url, options) => {
      reported.push({ url: String(url), options, metric: JSON.parse(options.body) });
      return { ok: true, status: 201 };
    };

    const response = new EventEmitter();
    response.statusCode = 201;
    let nextCalled = false;
    monitor({
      apiKey,
      ingestionUrl: 'http://127.0.0.1:5000/api/metrics/ingest',
    })({
      method: 'POST',
      baseUrl: '/v1',
      route: { path: '/users/:id' },
      params: { id: 'sensitive-user-id' },
    }, response, () => { nextCalled = true; });
    response.emit('finish');
    await delay(0);

    assert.equal(nextCalled, true);
    assert.equal(response.statusCode, 201);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].metric.method, 'POST');
    assert.equal(reported[0].metric.endpoint, '/v1/users/:id');
    assert.equal(JSON.stringify(reported[0].metric).includes('sensitive-user-id'), false);

    reported.length = 0;
    const ingestionResponse = new EventEmitter();
    ingestionResponse.statusCode = 201;
    monitor({
      apiKey,
      ingestionUrl: 'http://127.0.0.1:5000/api/metrics/ingest',
    })({
      method: 'POST',
      baseUrl: '',
      route: { path: '/api/metrics/ingest' },
      params: {},
    }, ingestionResponse, () => {});
    ingestionResponse.emit('finish');
    await delay(0);
    assert.equal(reported.length, 0, 'SDK must not report its own ingestion route');

    global.fetch = async () => { throw new Error('simulated reporting failure'); };
    const failedReportResponse = new EventEmitter();
    failedReportResponse.statusCode = 202;
    let failurePathNextCalled = false;
    monitor({
      apiKey,
      ingestionUrl: 'http://127.0.0.1:5000/api/metrics/ingest',
    })({
      method: 'GET',
      baseUrl: '',
      route: { path: '/report-failure' },
      params: {},
    }, failedReportResponse, () => { failurePathNextCalled = true; });
    failedReportResponse.emit('finish');
    await delay(0);
    assert.equal(failurePathNextCalled, true);
    assert.equal(failedReportResponse.statusCode, 202);
  } finally {
    global.fetch = originalFetch;
  }
}

async function verifyDemoServer(apiBaseUrl, token, projectId, apiKey) {
  const demo = spawn(process.execPath, [path.join(repositoryRoot, 'demo-server', 'index.js')], {
    cwd: repositoryRoot,
    env: {
      ...process.env,
      PORT: String(demoPort),
      TRACE_LITE_API_KEY: apiKey,
      TRACE_LITE_INGESTION_URL: `${apiBaseUrl}/api/metrics/ingest`,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  demo.stderr.setEncoding('utf8');
  demo.stderr.on('data', (chunk) => { stderr += chunk; });
  const demoBaseUrl = `http://127.0.0.1:${demoPort}`;

  try {
    let ready = false;
    const readyDeadline = Date.now() + 7000;
    while (Date.now() < readyDeadline && !ready) {
      if (demo.exitCode !== null) assert.fail(`Demo server exited during startup (code ${demo.exitCode}): ${stderr}`);
      try {
        const response = await fetch(endpoint(demoBaseUrl, '/api/users'));
        ready = response.ok;
      } catch {
        await delay(100);
      }
    }
    assert.ok(ready, `Demo server did not become ready: ${stderr}`);

    const listResponse = await fetch(endpoint(demoBaseUrl, '/api/users'));
    assert.equal(listResponse.status, 200);
    const users = await readJson(listResponse);
    assert.ok(Array.isArray(users));
    assert.ok(users.length > 0);

    const routeResponse = await fetch(endpoint(demoBaseUrl, '/api/users/1'));
    assert.equal(routeResponse.status, 200);
    const capturedRoute = await waitForMetric(apiBaseUrl, token, projectId, (item) => item.method === 'GET' && item.endpoint === '/api/users/:id');
    assert.ok(capturedRoute.requestCount >= 1);
    assert.equal(await mongoose.model('Metric').countDocuments({ projectId, endpoint: '/api/users/1' }), 0);

    const errorResponse = await fetch(endpoint(demoBaseUrl, '/api/error'));
    assert.equal(errorResponse.status, 500);
    const errorMetric = await waitForMetric(apiBaseUrl, token, projectId, (item) => item.method === 'GET' && item.endpoint === '/api/error' && item.errorCount >= 1);
    assert.ok(errorMetric);

    const metricsBeforeIngestion = await mongoose.model('Metric').countDocuments({ projectId });
    await delay(200);
    assert.equal(await mongoose.model('Metric').countDocuments({ projectId }), metricsBeforeIngestion, 'SDK must not recursively record its own ingestion request');
  } finally {
    demo.kill();
    await Promise.race([
      new Promise((resolve) => demo.once('exit', resolve)),
      delay(2000),
    ]);
  }
}

async function runBackendChecks() {
  const databaseUri = new URL(process.env.MONGODB_URI);
  demoPort = await awaitFreePort();

  const connectDB = require('../config/db');
  const app = require('../app');
  const User = require('../models/User');
  const Project = require('../models/Project');
  const Metric = require('../models/Metric');
  let backendServer;

  try {
    await connectDB();
  } catch {
    await mongoose.disconnect();
    console.log('SKIP: Local MongoDB is not available; no application data was changed.');
    return;
  }

  try {
    const userServer = app.listen(0, '127.0.0.1');
    backendServer = userServer;
    await new Promise((resolve, reject) => {
      userServer.once('listening', resolve);
      userServer.once('error', reject);
    });
    const apiBaseUrl = `http://127.0.0.1:${userServer.address().port}`;

    const nonce = crypto.randomBytes(8).toString('hex');
    const password = `TraceLite-${crypto.randomBytes(18).toString('hex')}`;
    const userA = { name: 'E2E User A', email: `e2e-a-${nonce}@example.invalid`, password };
    const userB = { name: 'E2E User B', email: `e2e-b-${nonce}@example.invalid`, password };

    let response = await request(apiBaseUrl, '/api/auth/me');
    assert.equal(response.status, 401);

    response = await request(apiBaseUrl, '/api/auth/register', { method: 'POST', body: { ...userA, password: 'short' } });
    assert.equal(response.status, 400);
    assert.equal((await readJson(response)).error, 'Validation failed');

    response = await request(apiBaseUrl, '/api/auth/register', { method: 'POST', body: userA });
    assert.equal(response.status, 201);
    const registration = await readJson(response);
    assert.equal(registration.user.email, userA.email);
    assert.equal(registration.user.password, undefined);

    response = await request(apiBaseUrl, '/api/auth/register', { method: 'POST', body: userA });
    assert.equal(response.status, 409);

    response = await request(apiBaseUrl, '/api/auth/login', { method: 'POST', body: { email: userA.email, password: 'incorrect' } });
    assert.equal(response.status, 401);
    response = await request(apiBaseUrl, '/api/auth/login', { method: 'POST', body: { email: userA.email, password } });
    assert.equal(response.status, 200);
    const loginA = await readJson(response);
    assert.ok(loginA.token);
    assert.equal(loginA.user.email, userA.email);
    const tokenA = loginA.token;
    const storedUser = await User.findOne({ email: userA.email }).select('+password');
    assert.ok(storedUser);
    assert.notEqual(storedUser.password, password);
    assert.equal(await require('bcryptjs').compare(password, storedUser.password), true);

    response = await request(apiBaseUrl, '/api/auth/me', { token: tokenA });
    assert.equal(response.status, 200);
    assert.deepEqual((await readJson(response)).user, loginA.user);
    response = await request(apiBaseUrl, '/api/auth/me', { token: 'not-a-jwt' });
    assert.equal(response.status, 401);

    response = await request(apiBaseUrl, '/api/projects');
    assert.equal(response.status, 401);
    response = await request(apiBaseUrl, '/api/projects', { method: 'POST', token: tokenA, body: { name: '   ' } });
    assert.equal(response.status, 400);

    response = await request(apiBaseUrl, '/api/projects', { method: 'POST', token: tokenA, body: { name: `E2E Project ${nonce}` } });
    assert.equal(response.status, 201);
    const created = await readJson(response);
    assert.ok(created.project.id);
    assert.ok(created.apiKey.startsWith('tl_live_'));
    const projectId = created.project.id;
    const projectKey = created.apiKey;
    const projectRecord = await Project.findById(projectId).select('+apiKeyHash');
    assert.equal(projectRecord.userId.toString(), loginA.user.id);
    assert.equal(projectRecord.apiKeyHash, crypto.createHash('sha256').update(projectKey).digest('hex'));
    assert.equal(Object.keys(projectRecord.toObject()).some((key) => key.toLowerCase() === 'apikey'), false);

    response = await request(apiBaseUrl, '/api/projects', { token: tokenA });
    assert.equal(response.status, 200);
    assert.equal((await readJson(response)).projects.length, 1);
    response = await request(apiBaseUrl, `/api/projects/${projectId}`, { token: tokenA });
    assert.equal(response.status, 200);
    assert.equal((await readJson(response)).project.id, projectId);

    response = await request(apiBaseUrl, '/api/auth/register', { method: 'POST', body: userB });
    assert.equal(response.status, 201);
    response = await request(apiBaseUrl, '/api/auth/login', { method: 'POST', body: { email: userB.email, password } });
    assert.equal(response.status, 200);
    const tokenB = (await readJson(response)).token;
    response = await request(apiBaseUrl, `/api/projects/${projectId}`, { token: tokenB });
    assert.equal(response.status, 404);
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/overview`, { token: tokenB });
    assert.equal(response.status, 404);

    response = await request(apiBaseUrl, '/api/metrics/ingest', { method: 'POST', apiKey: 'tl_live_invalid', body: { method: 'GET', endpoint: '/private', statusCode: 200, responseTime: 3 } });
    assert.equal(response.status, 401);
    response = await request(apiBaseUrl, '/api/metrics/ingest', { method: 'POST', apiKey: projectKey, body: { method: 'GET', endpoint: '/items/:id', statusCode: 200, responseTime: 12.5, timestamp: new Date(Date.now() - 3000).toISOString() } });
    assert.equal(response.status, 201);

    response = await request(apiBaseUrl, '/api/metrics/ingest', { method: 'POST', apiKey: projectKey, body: { method: 'GET', endpoint: '/bad', statusCode: 700, responseTime: -1 } });
    assert.equal(response.status, 400);
    assert.equal((await Metric.find({ projectId })).length, 1);

    const metrics = [
      { method: 'POST', endpoint: '/items', statusCode: 404, responseTime: 25, timestamp: new Date(Date.now() - 1000).toISOString() },
      { method: 'GET', endpoint: '/items/:id', statusCode: 503, responseTime: 40, timestamp: new Date().toISOString() },
    ];
    for (const metric of metrics) {
      response = await request(apiBaseUrl, '/api/metrics/ingest', { method: 'POST', apiKey: projectKey, body: metric });
      assert.equal(response.status, 201);
    }
    assert.equal(await Metric.countDocuments({ projectId }), 3);

    response = await request(apiBaseUrl, `/api/analytics/${projectId}/overview`, { token: tokenA });
    assert.equal(response.status, 200);
    const overview = await readJson(response);
    assert.equal(overview.totalRequests, 3);
    assert.equal(overview.errorCount, 2);

    response = await request(apiBaseUrl, `/api/analytics/${projectId}/endpoints`, { token: tokenA });
    assert.equal(response.status, 200);
    assert.ok((await readJson(response)).endpoints.some((entry) => entry.endpoint === '/items/:id' && entry.method === 'GET'));

    response = await request(apiBaseUrl, `/api/analytics/${projectId}/recent`);
    assert.equal(response.status, 401);
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/recent`, { token: tokenB });
    assert.equal(response.status, 404);
    response = await request(apiBaseUrl, `/api/analytics/not-an-object-id/recent`, { token: tokenA });
    assert.equal(response.status, 404);
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/recent`, { token: tokenA });
    assert.equal(response.status, 200);
    const recentData = await readJson(response);
    assert.equal(recentData.projectId, projectId);
    assert.equal(recentData.activities.length, 3);
    assert.deepEqual(
      recentData.activities.map((item) => item.statusCode),
      [503, 404, 200],
    );
    assert.deepEqual(
      Object.keys(recentData.activities[0]).sort(),
      ['_id', 'endpoint', 'method', 'responseTime', 'statusCode', 'timestamp'].sort(),
    );
    for (let index = 0; index < 9; index += 1) {
      response = await request(apiBaseUrl, '/api/metrics/ingest', {
        method: 'POST',
        apiKey: projectKey,
        body: { method: 'GET', endpoint: `/recent/${index}`, statusCode: 200, responseTime: index + 1 },
      });
      assert.equal(response.status, 201);
    }
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/recent`, { token: tokenA });
    const tenRecent = await readJson(response);
    assert.equal(tenRecent.activities.length, 10);
    assert.ok(new Date(tenRecent.activities[0].timestamp) >= new Date(tenRecent.activities[9].timestamp));

    response = await request(apiBaseUrl, `/api/analytics/${projectId}/errors?page=1&limit=1`, { token: tokenA });
    assert.equal(response.status, 200);
    const errorPage = await readJson(response);
    assert.equal(errorPage.total, 2);
    assert.equal(errorPage.errors.length, 1);
    assert.equal(errorPage.errors[0].statusCode, 503);
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/errors?page=2&limit=1`, { token: tokenA });
    assert.equal((await readJson(response)).errors.length, 1);
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/errors?page=0&limit=1`, { token: tokenA });
    assert.equal(response.status, 400);

    response = await request(apiBaseUrl, `/api/analytics/${projectId}/timeline?period=bogus`, { token: tokenA });
    assert.equal(response.status, 400);
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/timeline?period=24h`, { token: tokenA });
    assert.equal(response.status, 200);
    assert.ok(Array.isArray((await readJson(response)).timeline));

    response = await request(apiBaseUrl, `/api/projects/${projectId}/regenerate-key`, { method: 'POST', token: tokenA });
    assert.equal(response.status, 200);
    const regenerated = await readJson(response);
    assert.ok(regenerated.apiKey.startsWith('tl_live_'));
    response = await request(apiBaseUrl, '/api/metrics/ingest', { method: 'POST', apiKey: projectKey, body: { method: 'GET', endpoint: '/old-key', statusCode: 200, responseTime: 1 } });
    assert.equal(response.status, 401);
    const newProjectRecord = await Project.findById(projectId).select('+apiKeyHash');
    assert.equal(newProjectRecord.apiKeyHash, crypto.createHash('sha256').update(regenerated.apiKey).digest('hex'));

    const emptyProjectResponse = await request(apiBaseUrl, '/api/projects', { method: 'POST', token: tokenA, body: { name: `Empty Project ${nonce}` } });
    assert.equal(emptyProjectResponse.status, 201);
    const emptyProject = (await readJson(emptyProjectResponse)).project;
    response = await request(apiBaseUrl, `/api/analytics/${emptyProject.id}/overview`, { token: tokenA });
    assert.equal(response.status, 200);
    assert.equal((await readJson(response)).totalRequests, 0);
    response = await request(apiBaseUrl, `/api/analytics/${emptyProject.id}/endpoints`, { token: tokenA });
    assert.deepEqual((await readJson(response)).endpoints, []);
    response = await request(apiBaseUrl, `/api/analytics/${emptyProject.id}/recent`, { token: tokenA });
    assert.deepEqual((await readJson(response)).activities, []);
    response = await request(apiBaseUrl, `/api/analytics/${emptyProject.id}/errors`, { token: tokenA });
    assert.equal((await readJson(response)).total, 0);
    response = await request(apiBaseUrl, `/api/analytics/${emptyProject.id}/timeline?period=24h`, { token: tokenA });
    assert.deepEqual((await readJson(response)).timeline, []);

    await verifyDemoServer(apiBaseUrl, tokenA, projectId, regenerated.apiKey);

    const retainedMetrics = await Metric.countDocuments({ projectId });
    response = await request(apiBaseUrl, `/api/projects/${projectId}`, { method: 'DELETE', token: tokenA });
    assert.equal(response.status, 200);
    assert.equal(await Metric.countDocuments({ projectId }), retainedMetrics, 'Current project delete behavior retains metrics');
    response = await request(apiBaseUrl, `/api/analytics/${projectId}/overview`, { token: tokenA });
    assert.equal(response.status, 404);

    console.log('PASS: auth registration/login/me, validation, duplicate handling, and JWT rejection');
    console.log('PASS: owner-scoped project APIs, one-time key response, SHA-256 storage, and key rotation');
    console.log('PASS: ingestion key validation, metric validation/association, overview, endpoints, errors pagination, and timeline validation');
    console.log('PASS: recent activity authentication, project ownership, safe response fields, newest-first order, and empty project behavior');
    console.log('PASS: empty analytics, analytics ownership checks, and existing project-delete metric retention behavior');
    console.log('PASS: demo Express route capture, route-template sanitization, error capture, and non-recursive ingestion');
  } finally {
    await new Promise((resolve) => backendServer?.close(resolve) || resolve());
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

async function run() {
  if (process.argv[2] === '--worker') {
    await runBackendChecks();
    return;
  }

  const { monitor } = require('../../SDK/expressMonitor');
  await verifySdkConfiguration(monitor);
  await verifySdkMiddleware(monitor, `tl_live_${crypto.randomBytes(32).toString('hex')}`);
  console.log('PASS: SDK configuration guards, route-template sanitization, ingestion-route exclusion, and nonfatal reporting failures');

  if (!localMongoConfigured) {
    console.log('SKIP: Backend API, MongoDB, and demo-server checks require MONGODB_URI to point only to localhost or a loopback address. No database connection was attempted.');
    return;
  }

  const databaseName = `tracelite_e2e_${crypto.randomBytes(8).toString('hex')}`;
  const databaseUri = new URL(configuredMongoUri);
  databaseUri.pathname = `/${databaseName}`;
  const worker = spawn(process.execPath, [__filename, '--worker'], {
    env: {
      ...process.env,
      MONGODB_URI: databaseUri.toString(),
      JWT_SECRET: jwtSecret,
    },
    stdio: 'inherit',
  });
  const exitCode = await new Promise((resolve, reject) => {
    worker.once('error', reject);
    worker.once('exit', (code) => resolve(code));
  });
  if (exitCode !== 0) throw new Error('The isolated backend verification worker failed');
}

run().catch(async () => {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    } catch {
      // Do not mask the original failure or reveal database connection details.
    }
  }
  console.error('FAIL: End-to-end verification failed. Detailed request data and secrets were suppressed.');
  process.exitCode = 1;
});
