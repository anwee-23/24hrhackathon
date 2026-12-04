import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let isMongoConnected = false;

export const getIsMongoConnected = () => isMongoConnected;

const connectDB = async () => {
  const uri = process.env.DATABASE_URL;
  mongoose.set("bufferCommands", false);

  if (!uri || uri.trim() === "") {
    console.warn(
      "[PraniSeva] DATABASE_URL not configured — running with resilient in-memory store"
    );
    isMongoConnected = false;
    return;
  }

  try {
    const res = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    isMongoConnected = true;
    console.log("MongoDB connected: " + res.connection.host);
  } catch (error) {
    isMongoConnected = false;
    console.warn(
      "[PraniSeva] MongoDB connection unavailable — falling back to in-memory store:",
      error instanceof Error ? error.message : error
    );
  }
};

export default connectDB;