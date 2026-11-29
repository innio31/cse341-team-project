import mongoose from 'mongoose';

let database;

const connectToDb = async (options = {}) => {
  if (database) {
    return database;
  }

  const connectionString = options.connectionString || process.env.MONGODB_URI;
  const databaseName = options.databaseName || process.env.MONGODB_DB_NAME || 'kizuna';

  if (!connectionString) {
    throw new Error('MONGODB_URI is required.');
  }

  // Connect using Mongoose
  await mongoose.connect(connectionString, {
    dbName: databaseName
  });

  console.log('Connected to MongoDB via Mongoose');

  // Bridge to the native driver for legacy code
  database = mongoose.connection.db;
  return database;
};

const getDb = () => {
  if (!database) {
    throw new Error('Database not initialized. Call connectToDb first.');
  }
  return database;
};

const closeDb = async () => {
  await mongoose.disconnect();
  database = undefined;
};

export { closeDb, connectToDb, getDb };