const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/college_event_db',
  fallbackMemoryDb: process.env.FALLBACK_MEMORY_DB === 'true',
  jwtSecret: process.env.JWT_SECRET || 'cem_fallback_jwt_secret_dev_only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  qrSecret: process.env.QR_SECRET || process.env.JWT_SECRET || 'cem_fallback_qr_secret',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"CampusEvents" <noreply@collegeevents.edu>',
  },
};
