import { env } from "./config/env.js";

import { createLogger } from "../infrastructure/logging/logger.js";

import {
  connectToDatabase,
  disconnectFromDatabase,
} from "../infrastructure/database/mongo.connection.js";

import { createHttpApp } from "../presentation/http/app.js";

export function createContainer() {
  const logger = createLogger(env.LOG_LEVEL);
  

  const app = createHttpApp({
    logger,
    clientOrigin: env.CLIENT_ORIGIN,
  });

  return {
    app,
    logger,
    port: env.PORT,

    connectDatabase: () =>
      connectToDatabase(env.MONGODB_URI, logger),

    disconnectDatabase: () =>
      disconnectFromDatabase(logger),
  };
}