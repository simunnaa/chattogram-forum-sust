const mongoose = require('mongoose');
async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('MONGO_URI is required. Copy .env.example to .env and configure MongoDB.');
  mongoose.set('strictQuery', true);
  // Filters are constructed from allowlisted scalar inputs; no client query object is passed through.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, autoIndex: process.env.NODE_ENV !== 'production' });
  return mongoose.connection;
}
module.exports = connectDB;
