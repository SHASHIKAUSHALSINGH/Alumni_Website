const mongoose = require('mongoose');
const { redactMongoUri } = require('../utils/dbError');

let listenersAttached = false;

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('⚠️ MongoDB disconnected; waiting for driver recovery');
    }
  });

  mongoose.connection.on('reconnected', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.log('✅ MongoDB reconnected');
    }
  });

  mongoose.connection.on('error', (err) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error('❌ MongoDB connection error:', redactMongoUri(err?.message || 'Unknown error'));
    }
  });
};

const getPositiveInt = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

/**
 * Establishes and reuses a single process-wide Mongoose connection pool with
 * bounded exponential backoff for transient initial startup failures.
 */
const connectDB = async (options = {}) => {
  const uri = options.uri !== undefined ? options.uri : process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  attachConnectionListeners();

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const maxRetries = getPositiveInt(
    options.maxRetries ?? process.env.MONGO_CONNECT_MAX_RETRIES,
    5
  );
  const initialDelayMs = getPositiveInt(
    options.initialDelayMs ?? process.env.MONGO_CONNECT_INITIAL_DELAY_MS,
    1000
  );
  const maxDelayMs = getPositiveInt(
    options.maxDelayMs ?? process.env.MONGO_CONNECT_MAX_DELAY_MS,
    16000
  );
  const sleep = typeof options.sleepFn === 'function' ? options.sleepFn : defaultSleep;

  const connectOptions = {
    maxPoolSize: getPositiveInt(process.env.MONGO_MAX_POOL_SIZE, 10),
    serverSelectionTimeoutMS: getPositiveInt(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS, 5000),
    bufferTimeoutMS: getPositiveInt(process.env.MONGO_BUFFER_TIMEOUT_MS, 5000),
    socketTimeoutMS: getPositiveInt(process.env.MONGO_SOCKET_TIMEOUT_MS, 45000)
  };

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, connectOptions);
      console.log('✅ MongoDB Connected');
      return conn;
    } catch (error) {
      const safeMsg = redactMongoUri(error?.message || 'Unknown connection error');
      if (attempt < maxRetries) {
        const delayMs = Math.min(maxDelayMs, initialDelayMs * Math.pow(2, attempt - 1));
        console.warn(
          `⚠️ MongoDB connection attempt ${attempt}/${maxRetries} failed: ${safeMsg}. Retrying in ${delayMs}ms...`
        );
        await sleep(delayMs);
      } else {
        console.error(`❌ MongoDB initial connection failed after ${maxRetries} attempts: ${safeMsg}`);
        throw new Error(`MongoDB connection failed after ${maxRetries} attempts: ${safeMsg}`);
      }
    }
  }

  return null;
};

/**
 * Runs a lightweight ping over the existing Mongoose connection pool with a bounded timeout.
 */
const checkDatabaseReadiness = async ({ timeoutMs } = {}) => {
  const effectiveTimeoutMs = getPositiveInt(
    timeoutMs ?? process.env.MONGO_READY_TIMEOUT_MS,
    2500
  );

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return { ready: false };
  }

  let timerId;
  try {
    const pingPromise = mongoose.connection.db
      .admin()
      .command({ ping: 1 }, { maxTimeMS: effectiveTimeoutMs });

    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error('Database ping timed out'));
      }, effectiveTimeoutMs);
    });

    const result = await Promise.race([pingPromise, timeoutPromise]);
    return { ready: Boolean(result && result.ok === 1) };
  } catch {
    return { ready: false };
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.checkDatabaseReadiness = checkDatabaseReadiness;
module.exports.attachConnectionListeners = attachConnectionListeners;
