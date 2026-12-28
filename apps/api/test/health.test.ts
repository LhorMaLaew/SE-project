import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db/client.js";
import { loadEnv } from "../src/env.js";

// Needs a real PostgreSQL: run `pnpm db:up` and set DATABASE_URL (see README).
const database = createDatabase(loadEnv().DATABASE_URL);
afterAll(() => database.close());

describe("GET /api/health with PostgreSQL", () => {
  it("reports the database as up", async () => {
    const res = await request(createApp({ pingDatabase: database.ping })).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "up" });
  });
});
