import { healthSchema } from "@ngan-tun/shared";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app.js";

afterEach(() => vi.restoreAllMocks());

describe("GET /api/health", () => {
  it("returns 200 when the database answers", async () => {
    const res = await request(createApp({ pingDatabase: async () => {} })).get("/api/health");
    expect(res.status).toBe(200);
    expect(healthSchema.parse(res.body)).toEqual({ status: "ok", database: "up" });
  });

  it("returns 503 without error details when the database is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const pingDatabase = async () => {
      throw new Error("connect ECONNREFUSED db.internal");
    };
    const res = await request(createApp({ pingDatabase })).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "error", database: "down" });
  });
});

describe("error responses", () => {
  const app = createApp({ pingDatabase: async () => {} });

  it("returns a JSON 404 for an unknown path", async () => {
    const res = await request(app).get("/api/unknown");
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_FOUND");
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("BAD_REQUEST");
  });
});
