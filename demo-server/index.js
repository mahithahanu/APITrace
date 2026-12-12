require('dotenv').config();

const express = require('express');
const { monitor } = require('../SDK/expressMonitor');

const app = express();
const port = process.env.PORT || 3001;
const users = [
  { id: '1', name: 'Ava' },
  { id: '2', name: 'Noah' },
];

app.use(express.json());
app.use(
  monitor({
    apiKey: process.env.TRACE_LITE_API_KEY,
    ingestionUrl: process.env.TRACE_LITE_INGESTION_URL || 'http://localhost:5000/api/metrics/ingest',
  })
);

app.get('/api/users', (req, res) => {
  res.json(users);
});

app.get('/api/users/:id', (req, res) => {
  const user = users.find(({ id }) => id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json(user);
});

app.post('/api/users', (req, res) => {
  const user = {
    id: String(users.length + 1),
    name: typeof req.body.name === 'string' ? req.body.name : 'New user',
  };
  users.push(user);
  return res.status(201).json(user);
});

app.get('/api/slow', (req, res) => {
  setTimeout(() => {
    res.json({ message: 'Slow response completed' });
  }, 1000);
});

app.get('/api/error', (req, res) => {
  res.status(500).json({ error: 'Demo server error' });
});

app.listen(port, () => {
  console.log(`TraceLite demo server listening on port ${port}`);
});
