require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const models = require('../models');
(async () => {
  await connectDB();
  for (const [name, model] of Object.entries(models)) { await model.createIndexes(); console.log(`Indexes ensured: ${name}`); }
})().catch(error => { console.error(`Index creation failed: ${error.name}. Check duplicate records before retrying.`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
