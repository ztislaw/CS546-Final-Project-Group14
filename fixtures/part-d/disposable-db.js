// Explicit opt-in preload for local demo runs. Production configuration is unchanged.
// Used with node --import; does not connect to or delete any database itself.
import { mongoConfig } from '../../config/settings.js';
const database = process.env.PART_D_DATABASE;
const serverUrl = process.env.PART_D_MONGO_URL || 'mongodb://127.0.0.1:27028/';
if (process.env.PART_D_DISPOSABLE !== '1' || !/^stevens_marketplace_part_d_demo(?:_[a-z0-9]+)?$/.test(database || '')) {
  throw new Error('Explicitly set PART_D_DISPOSABLE=1 and PART_D_DATABASE=stevens_marketplace_part_d_demo (or that name with an alphanumeric suffix).');
}
const parsed = new URL(serverUrl);
if (parsed.protocol !== 'mongodb:' || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || parsed.username || parsed.password || parsed.search || !['', '/'].includes(parsed.pathname)) {
  throw new Error('Part D demo database must use a single local MongoDB host without credentials, options, or a database path.');
}
mongoConfig.serverUrl = serverUrl;
mongoConfig.database = database;
console.log(`Part D disposable database: ${database} at ${serverUrl}`);
