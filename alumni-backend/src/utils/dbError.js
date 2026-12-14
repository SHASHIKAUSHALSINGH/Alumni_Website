const DATABASE_UNAVAILABLE_ERROR_NAMES = new Set([
  'MongooseServerSelectionError',
  'MongoServerSelectionError',
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoTimeoutError',
  'MongoTopologyClosedError',
  'MongoExpiredSessionError',
  'MongoNotConnectedError'
]);

const DATABASE_UNAVAILABLE_CODES = new Set([
  91,
  189,
  11600,
  11602,
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EHOSTUNREACH'
]);

const DATABASE_UNAVAILABLE_MESSAGE_RE =
  /buffering timed out|client must be connected|topology was destroyed|connection .* closed|server selection timed out|not connected/i;

/**
 * Scrubs MongoDB connection strings and embedded user:pass credentials from loggable text.
 */
const redactMongoUri = (input) => {
  if (input === undefined || input === null) return '';
  const text = input instanceof Error ? input.message : String(input);
  return text
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`<>]+/gi, 'mongodb://[REDACTED]')
    .replace(/\/\/[^/\s:@]+:[^/\s@]+@/g, '//[REDACTED]@');
};

/**
 * Identifies transient MongoDB/Mongoose unavailability errors (disconnected, network, selection, buffering).
 */
const isDatabaseUnavailableError = (err) => {
  if (!err) return false;
  if (err.isDatabaseUnavailable === true) return true;
  if (err.name && DATABASE_UNAVAILABLE_ERROR_NAMES.has(err.name)) return true;
  if (err.code !== undefined && DATABASE_UNAVAILABLE_CODES.has(err.code)) return true;
  if (typeof err.message === 'string' && DATABASE_UNAVAILABLE_MESSAGE_RE.test(err.message)) {
    return true;
  }
  return false;
};

module.exports = {
  redactMongoUri,
  isDatabaseUnavailableError
};
