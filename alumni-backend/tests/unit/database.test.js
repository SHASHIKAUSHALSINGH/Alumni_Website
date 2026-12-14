const mongoose = require('mongoose');
const connectDB = require('../../src/config/database');
const { checkDatabaseReadiness } = require('../../src/config/database');
const { redactMongoUri, isDatabaseUnavailableError } = require('../../src/utils/dbError');

describe('Database resilience & readiness utilities', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('redactMongoUri removes MongoDB URIs and credentials', () => {
    const raw =
      'connect ECONNREFUSED mongodb+srv://alice:SecretPass123@cluster0.abcd.mongodb.net/alumni?retryWrites=true';
    const scrubbed = redactMongoUri(raw);
    expect(scrubbed).not.toContain('alice');
    expect(scrubbed).not.toContain('SecretPass123');
    expect(scrubbed).not.toContain('cluster0.abcd.mongodb.net');
    expect(scrubbed).toContain('mongodb://[REDACTED]');
  });

  test('isDatabaseUnavailableError identifies Mongoose/MongoDB availability failures', () => {
    const selErr = new Error('Server selection timed out');
    selErr.name = 'MongooseServerSelectionError';
    expect(isDatabaseUnavailableError(selErr)).toBe(true);

    const bufErr = new Error('Operation `alumni.find()` buffering timed out after 5000ms');
    bufErr.name = 'MongooseError';
    expect(isDatabaseUnavailableError(bufErr)).toBe(true);

    expect(isDatabaseUnavailableError(new Error('Validation failed'))).toBe(false);
  });

  test('connectDB retries transient startup failures with exponential backoff and succeeds', async () => {
    const fakeConn = { connection: { host: '127.0.0.1' } };
    const delays = [];
    const sleepFn = jest.fn(async (ms) => {
      delays.push(ms);
    });

    const connectSpy = jest
      .spyOn(mongoose, 'connect')
      .mockRejectedValueOnce(new Error('transient error 1'))
      .mockRejectedValueOnce(new Error('transient error 2'))
      .mockResolvedValueOnce(fakeConn);

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    const res = await connectDB({
      uri: 'mongodb+srv://user:secretpass@cluster0.example.mongodb.net/alumni',
      maxRetries: 4,
      initialDelayMs: 100,
      maxDelayMs: 500,
      sleepFn
    });

    expect(res).toBe(fakeConn);
    expect(connectSpy).toHaveBeenCalledTimes(3);
    expect(delays).toEqual([100, 200]);
    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(logSpy).toHaveBeenCalledWith('✅ MongoDB Connected');
  });

  test('connectDB throws sanitized error without exiting process or leaking credentials after max retries', async () => {
    const sleepFn = jest.fn(async () => {});
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    jest
      .spyOn(mongoose, 'connect')
      .mockRejectedValue(
        new Error('Failed for mongodb+srv://dbadmin:SuperSecret@cluster0.example.net/test')
      );
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      connectDB({
        uri: 'mongodb+srv://dbadmin:SuperSecret@cluster0.example.net/test',
        maxRetries: 3,
        initialDelayMs: 10,
        maxDelayMs: 50,
        sleepFn
      })
    ).rejects.toThrow('MongoDB connection failed after 3 attempts');

    expect(exitSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(2);
    const errOutput = errSpy.mock.calls.flat().join(' ');
    expect(errOutput).not.toContain('SuperSecret');
    expect(errOutput).not.toContain('dbadmin');
    expect(errOutput).toContain('mongodb://[REDACTED]');
  });

  test('checkDatabaseReadiness reuses existing pool, handles ping success and timeout without creating connections', async () => {
    const createConnSpy = jest.spyOn(mongoose, 'createConnection');
    const connectSpy = jest.spyOn(mongoose, 'connect');

    // Disconnected case
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 0
    });
    expect(await checkDatabaseReadiness({ timeoutMs: 50 })).toEqual({ ready: false });

    // Connected & healthy ping
    const commandMock = jest.fn().mockResolvedValue({ ok: 1 });
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1
    });
    Object.defineProperty(mongoose.connection, 'db', {
      configurable: true,
      get: () => ({ admin: () => ({ command: commandMock }) })
    });

    expect(await checkDatabaseReadiness({ timeoutMs: 200 })).toEqual({ ready: true });
    expect(commandMock).toHaveBeenCalledWith({ ping: 1 }, { maxTimeMS: 200 });

    // Timeout case
    commandMock.mockImplementation(() => new Promise(() => {}));
    expect(await checkDatabaseReadiness({ timeoutMs: 25 })).toEqual({ ready: false });

    expect(createConnSpy).not.toHaveBeenCalled();
    expect(connectSpy).not.toHaveBeenCalled();
  });
});
