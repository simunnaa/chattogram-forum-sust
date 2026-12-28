require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const createApp = require('./app');
async function startServer() {
  await connectDB();
  const app = createApp();
  const port = Number(process.env.PORT || 5050);
  const server = app.listen(port, '0.0.0.0', () => console.log(`Chattogram Forum, SUST API listening on port ${port}`));
  let stopping = false;
  async function shutdown() {
    if (stopping) return; stopping = true;
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
    setTimeout(() => { server.closeAllConnections(); mongoose.disconnect().finally(() => process.exit(1)); }, 10000).unref();
  }
  process.once('SIGTERM', shutdown); process.once('SIGINT', shutdown);
  return server;
}
if (require.main === module) startServer().catch(error => { console.error(`Startup failed: ${error.message.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/g, '[database URL]')}`); process.exitCode = 1; });
module.exports = { startServer };
