import mongoose from "mongoose";
import type { Logger } from "pino";

export async function connectToDatabase(
  uri: string,
  logger: Logger,
): Promise<void> {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  logger.info("MongoDB connection established");
}

export async function disconnectFromDatabase(
  logger: Logger,
): Promise<void> {
  await mongoose.disconnect();

  logger.info("MongoDB connection closed");
}