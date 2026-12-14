import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from "express";

import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import type { Logger } from "pino";

import { healthRouter } from "./routes/v1/health.routes.js";

interface HttpAppConfig {
  logger: Logger;
  clientOrigin: string;
}

function getErrorStatus(error: unknown): number {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number" &&
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status <= 599
  ) {
    return error.status;
  }

  return 500;
}

export function createHttpApp({
  logger,
  clientOrigin,
}: HttpAppConfig): express.Express {
  const app = express();

  app.disable("x-powered-by");

  // Security headers
  app.use(helmet());

  // HTTP request logging
  app.use(pinoHttp({ logger }));

  // Cross-origin resource sharing
  app.use(
    cors({
      origin: clientOrigin,
      credentials: true,
    }),
  );

  // JSON request body parsing
  app.use(
    express.json({
      limit: "1mb",
    }),
  );

  // API routes
  app.use("/api/v1", healthRouter);

  // Route not found
  const notFoundHandler: RequestHandler = (_request, response) => {
    response.status(404).json({
      success: false,
      error: {
        code: "ROUTE_NOT_FOUND",
        message: "The requested endpoint was not found.",
        details: {},
      },
    });
  };

  app.use(notFoundHandler);

  // Centralized error handling
  const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
  ) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    const statusCode = getErrorStatus(error);

    const errorName =
      error instanceof Error ? error.name : "UnknownError";

    if (statusCode >= 500) {
      logger.error({ errorName }, "Unhandled HTTP request error");
    } else {
      logger.warn({ errorName }, "HTTP request rejected");
    }

    response.status(statusCode).json({
      success: false,
      error: {
        code:
          statusCode === 400
            ? "INVALID_REQUEST"
            : statusCode === 413
              ? "PAYLOAD_TOO_LARGE"
              : statusCode >= 500
                ? "INTERNAL_SERVER_ERROR"
                : "REQUEST_ERROR",

        message:
          statusCode >= 500
            ? "An unexpected error occurred."
            : "The request could not be processed.",

        details: {},
      },
    });
  };

  app.use(errorHandler);

  return app;
}