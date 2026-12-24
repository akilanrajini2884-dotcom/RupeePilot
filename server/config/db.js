import mongoose from 'mongoose';

// Cache across warm Vercel Serverless invocations so concurrent requests share one pool
const globalCache = globalThis.__rupeepilotMongoose || {
  conn: null,
  promise: null,
};
globalThis.__rupeepilotMongoose = globalCache;

export async function connectDB() {
  // Reuse active established connection immediately
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri || uri.includes('<username>')) {
    throw new Error(
      'MONGODB_URI is missing or still a placeholder. Set a valid MongoDB connection string in your environment variables.'
    );
  }

  if (!globalCache.promise) {
    mongoose.set('strictQuery', true);
    const isServerless = Boolean(process.env.VERCEL);

    globalCache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: isServerless ? 10 : 20,
        minPoolSize: isServerless ? 1 : 2,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 45000,
      })
      .then((mongooseInstance) => {
        console.log('[RupeePilot DB] Connected to MongoDB safely (cached pool)');
        return mongooseInstance.connection;
      })
      .catch((err) => {
        // Clear failed promise so subsequent invocations can retry cleanly
        globalCache.promise = null;
        globalCache.conn = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
