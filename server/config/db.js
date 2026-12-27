import mongoose from 'mongoose';
import env from './env.js';

let connectPromise = null;
let listenersAttached = false;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(env.MONGO_URI)
      .then((conn) => {
        console.log(`✅ MongoDB connected: ${conn.connection.db.databaseName}`);
        return conn.connection;
      })
      .catch((error) => {
        connectPromise = null;
        console.error(`❌ MongoDB connection error: ${error.message}`);
        if (process.env.VERCEL) {
          throw error;
        }
        process.exit(1);
      });
  }

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('error', (err) => {
      console.error(`❌ MongoDB runtime error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected.');
    });
  }

  return connectPromise;
};

export default connectDB;
