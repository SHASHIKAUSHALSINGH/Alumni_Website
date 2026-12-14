const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const connectDB = require('./config/database');
const { redactMongoUri } = require('./utils/dbError');
const seedAdmin = require('./utils/seedAdmin');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await seedAdmin();

    // Idempotently seed default institutions and departments on startup if present
    try {
      const { seedInstitutions } = require('./seeds/institutions');
      await seedInstitutions();
    } catch (err) {
      if (err.code !== 'MODULE_NOT_FOUND') {
        console.error('⚠️ Failed to seed institutions:', err.message);
      }
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 API: http://localhost:${PORT}/api`);
      console.log(`🏥 Health: http://localhost:${PORT}/api/health`);
      console.log(`🩺 Readiness: http://localhost:${PORT}/api/ready`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', redactMongoUri(error?.message || error));
    process.exit(1);
  }
};

startServer();
