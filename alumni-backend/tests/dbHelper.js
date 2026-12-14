const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

const connectTestDB = async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-isolated-tests';
  // Ensure live MONGODB_URI can never be used by accident
  delete process.env.MONGODB_URI;

  mongoServer = await MongoMemoryServer.create({
    instance: {
      args: ['--setParameter', 'indexBuildMinAvailableDiskSpaceMB=50']
    }
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  return uri;
};

const clearTestDB = async () => {
  if (mongoose.connection.readyState !== 1) return;
  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
};

const closeTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
};

module.exports = {
  connectTestDB,
  clearTestDB,
  closeTestDB
};
