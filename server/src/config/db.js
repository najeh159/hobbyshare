import mongoose from 'mongoose';
import { env } from './env.js';
import { Review } from '../models/index.js';

export async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`[db] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  // Reviews used to allow one per booking. They are now one per author, so a
  // completed rental can be reviewed by both the renter and the owner. Syncing
  // drops the old unique bookingId index and creates the compound one.
  try {
    await Review.syncIndexes();
  } catch (error) {
    console.warn('[db] Could not sync review indexes:', error.message);
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
