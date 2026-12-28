// A loopback-only preview with a disposable replica set and per-run credentials.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const fromApi = createRequire(path.join(root, 'backend/package.json'));
const { MongoMemoryReplSet } = fromApi('mongodb-memory-server');
const mongoose = fromApi('mongoose');
const origin = 'http://127.0.0.1:5050';
const frontendDist = path.join(root, 'frontend/dist');
await access(path.join(frontendDist, 'index.html'));
const dir = await mkdtemp(path.join(tmpdir(), 'forum-demo-'));
let database, server, stopping;

function stop() {
  return stopping ??= (async () => {
    try {
      if (server?.listening) {
        server.close();
        server.closeAllConnections();
      }
      await mongoose.disconnect();
    } finally {
      await database?.stop();
      await rm(dir, { recursive: true, force: true });
    }
  })();
}

try {
  // Neither a shell database URL nor a previously configured .env selects the demo database.
  Object.assign(process.env, {
    NODE_ENV: 'development', MONGO_URI: '', PUBLIC_BASE_URL: '', CLIENT_ORIGIN: origin,
    COOKIE_SECURE: 'false', TRUST_PROXY: '0', SESSION_HOURS: '1', MEDIA_STORAGE: 'mongodb',
    CF_ACCESS_TEAM_URL: '', CF_ACCESS_AUD: '', SESSION_SECRET: randomBytes(48).toString('hex'),
  });
  const { createAdmin } = fromApi('./scripts/createAdmin');
  const { seedDemo } = fromApi('./scripts/seed');
  const { createApp } = fromApi('./app');
  const models = fromApi('./models');
  database = await MongoMemoryReplSet.create({
    binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
    instanceOpts: [{ dbPath: dir, ip: '127.0.0.1', args: ['--nounixsocket', '--setParameter', 'diagnosticDataCollectionEnabled=false'] }],
    // Let this launcher shut down MongoDB before the process group exits.
    replSet: { count: 1, ip: '127.0.0.1', spawn: { detached: process.platform !== 'win32' } },
  });
  await mongoose.connect(database.getUri('forum_demo'));
  await Promise.all(Object.values(models).map(model => model.init()));
  await seedDemo({ allow: true });
  const password = 'Aa9!' + randomBytes(16).toString('hex');
  await createAdmin({ username: 'demo-admin', name: 'Demo Admin', password });
  const app = createApp({ frontendDist, clientOrigin: origin, uploadDir: path.join(dir, 'uploads') });
  server = app.listen(5050, '127.0.0.1');
  await once(server, 'listening');
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  console.log('Local demo at ' + origin);
  console.log('Admin page ' + origin + '/admin/login');
  console.log('Username  demo-admin');
  console.log('Password  ' + password);
  console.log('Use fictional details. Press Ctrl+C to discard the demo database.');
} catch (error) {
  await stop();
  console.error(error.code === 'EADDRINUSE' ? 'Port 5050 is occupied. Stop the other local server and retry.' : 'Local demo failed. ' + error.message);
  process.exitCode = 1;
}
