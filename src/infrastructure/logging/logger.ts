import pino, { type Logger } from "pino";

type LogLevel =
  | "fatal"
  | "error"
  | "warn"
  | "info"
  | "debug"
  | "trace"
  | "silent";

export function createLogger(level: LogLevel): Logger {
  return pino({
    level,

    base: {
      service: "learning-platform-server",
    },

    timestamp: pino.stdTimeFunctions.isoTime,

    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers.set-cookie",
        "*.password",
        "*.accessToken",
        "*.refreshToken",
        "*.secret",
        "*.apiKey",
      ],
      censor: "[REDACTED]",
    },
  });
}