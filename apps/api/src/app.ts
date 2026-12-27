import type { Health } from "@ngan-tun/shared";
import express, { type ErrorRequestHandler } from "express";

export interface AppDependencies {
  /** Resolves when the database answers, rejects when it does not. */
  pingDatabase: () => Promise<void>;
}

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  // Errors such as malformed JSON carry a 4xx status; anything else is a server fault.
  const status = error?.status >= 400 && error?.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res
    .status(status)
    .json(
      status === 500
        ? { code: "INTERNAL_ERROR", message: "Something went wrong" }
        : { code: "BAD_REQUEST", message: "The request could not be read" },
    );
};

export function createApp({ pingDatabase }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json());

  app.get("/api/health", async (_req, res) => {
    try {
      await pingDatabase();
      res.json({ status: "ok", database: "up" } satisfies Health);
    } catch (error) {
      console.error("Health check failed:", error instanceof Error ? error.message : error);
      res.status(503).json({ status: "error", database: "down" } satisfies Health);
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ code: "NOT_FOUND", message: "Resource not found" });
  });
  app.use(handleError);

  return app;
}
