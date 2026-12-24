import mongoose from 'mongoose';

let isConnected = false;

export async function connectDB() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri || uri.includes('<username>')) {
    throw new Error(
      'MONGODB_URI is missing or still a placeholder. Set a valid MongoDB connection string in server/.env.'
    );
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  isConnected = true;
  console.log('[RupeePilot DB] Connected to MongoDB safely (pool ready)');
  return mongoose.connection;
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
