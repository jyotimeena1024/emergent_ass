import mongoose from 'mongoose';

/**
 * Connects to MongoDB Atlas using MONGODB_URI.
 * Uses an explicit dbName so dev and test runs stay isolated even if the URI omits a path.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables.');
  }

  const dbName = process.env.MONGODB_DB || 'mini_crm';
  await mongoose.connect(uri, { dbName });
  console.log(`MongoDB connected (db: ${mongoose.connection.name})`);
}
