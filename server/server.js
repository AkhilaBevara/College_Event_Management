const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./seedData');

async function startServer() {
  try {
    const { usingMemoryDb } = await connectDB();
    if (usingMemoryDb) {
      await seedDatabase({ reset: false });
      console.log('Seeded initial demo data into in-memory MongoDB.');
    }

    const server = app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async () => {
      console.log('Shutting down server...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
