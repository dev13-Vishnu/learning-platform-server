import { createServer } from "node:http";

import { createContainer } from "./container.js";

const container = createContainer();

const server = createServer(container.app);

let isShuttingDown = false;

function getErrorName(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}

async function startServer(): Promise<void> {
  try {
    await container.connectDatabase();

    if (isShuttingDown) {
      return;
    }

    server.listen(container.port, () => {
      container.logger.info(
        { port: container.port },
        "HTTP server started",
      );
    });
  } catch (error: unknown) {
    container.logger.fatal(
      { errorName: getErrorName(error) },
      "Application startup failed",
    );

    process.exitCode = 1;
  }
}

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  container.logger.info(
    { signal },
    "Shutdown signal received",
  );

  try {
    if (server.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }

    await container.disconnectDatabase();

    container.logger.info("Application shutdown completed");
  } catch (error: unknown) {
    container.logger.error(
      { errorName: getErrorName(error) },
      "Application shutdown failed",
    );

    process.exitCode = 1;
  }
}

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

server.on("error", (error) => {
  container.logger.fatal(
    { errorName: error.name },
    "HTTP server error",
  ); 

  process.exitCode = 1;

  void shutdown("SIGTERM");
});

void startServer();