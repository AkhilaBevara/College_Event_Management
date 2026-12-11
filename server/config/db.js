const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

/**
 * Connect to MongoDB using MONGO_URI. In development, optionally falls back to
 * an in-memory MongoDB instance when local mongod is unavailable.
 */
async function connectDB() {
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return { usingMemoryDb: false };
  } catch (err) {
    if (env.nodeEnv !== 'production' && env.fallbackMemoryDb) {
      console.warn(
        `Local MongoDB unavailable (${err.message}). Starting in-memory MongoDB for development...`
      );
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      await mongoose.connect(memUri);
      console.log('In-memory MongoDB connected.');
      return { usingMemoryDb: true };
    }
    throw err;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
