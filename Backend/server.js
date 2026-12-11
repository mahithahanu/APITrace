require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const port = process.env.PORT || 5000;

async function startServer() {
  await connectDB();

  app.listen(port, () => {
    console.log(`APITrace backend listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start APITrace backend:', error);
  process.exit(1);
});
