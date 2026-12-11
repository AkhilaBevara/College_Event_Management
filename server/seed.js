const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./seedData');

async function runSeed() {
  try {
    const { usingMemoryDb } = await connectDB();
    if (usingMemoryDb) {
      console.warn(
        'Note: Connected to ephemeral in-memory MongoDB because local mongod is not running.'
      );
    }
    await seedDatabase({ reset: true });
    console.log('Seed completed successfully:');
    console.log('  Admin:      admin@college.edu / Password123!');
    console.log('  Organizer1: organizer1@college.edu / Password123!');
    console.log('  Organizer2: organizer2@college.edu / Password123!');
    console.log('  Students:   student1@college.edu .. student5@college.edu / Password123!');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

runSeed();
