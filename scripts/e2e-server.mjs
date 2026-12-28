// Isolated browser-test server. Never used by npm start or a deployment.
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));
const requireBackend = createRequire(path.join(root, 'backend/package.json'));
const { MongoMemoryReplSet } = requireBackend('mongodb-memory-server');
const mongoose = requireBackend('mongoose');
const bcrypt = requireBackend('bcryptjs');
if (!process.env.FORUM_E2E_PASSWORD) throw new Error('Use npm run test:e2e to start the isolated test server.');
const dir = await mkdtemp(path.join(tmpdir(), 'forum-e2e-'));
Object.assign(process.env, {
  NODE_ENV: 'test', MONGO_URI: '', COOKIE_SECURE: 'false', MAINTENANCE_MODE: 'false',
  CF_ACCESS_TEAM_URL: '', CF_ACCESS_AUD: '', MEDIA_STORAGE: 'disk',
});
process.env.CLIENT_ORIGIN = 'http://127.0.0.1:4173';
process.env.PUBLIC_BASE_URL = '';
process.env.SESSION_SECRET = randomBytes(48).toString('hex');
const database = await MongoMemoryReplSet.create({
  binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
  instanceOpts: [{ dbPath: dir, args: ['--nounixsocket', '--setParameter', 'diagnosticDataCollectionEnabled=false'] }],
  // Let this launcher shut down MongoDB before the process group exits.
  replSet: { count: 1, ip: '127.0.0.1', spawn: { detached: process.platform !== 'win32' } },
});
await mongoose.connect(database.getUri('csf_e2e'));
const models = requireBackend('./models');
await Promise.all(Object.values(models).map(model => model.init()));
await models.Admin.create({ username: 'e2e-admin', name: 'Browser Test Administrator', password: await bcrypt.hash(process.env.FORUM_E2E_PASSWORD, 12), role: 'superadmin', active: true });
const { seedDemo } = requireBackend('./scripts/seed');
await seedDemo({ allow: true });
const { createApp } = requireBackend('./app');
const app = createApp({ nodeEnv: 'test', disableRateLimit: true, uploadDir: path.join(dir, 'uploads'), frontendDist: path.join(root, 'frontend/dist'), clientOrigin: process.env.CLIENT_ORIGIN });
const server = app.listen(4173, '127.0.0.1', () => console.log('Browser-test application ready on http://127.0.0.1:4173'));
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  server.close();
  await mongoose.disconnect();
  await database.stop();
  await rm(dir, { recursive: true, force: true });
  process.exit(0);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
