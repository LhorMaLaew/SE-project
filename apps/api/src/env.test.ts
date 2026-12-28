import { describe, expect, it } from "vitest";
import { loadEnv } from "./env.js";

describe("loadEnv", () => {
  it("uses port 3000 by default", () => {
    expect(loadEnv({ DATABASE_URL: "postgres://localhost/db" }).PORT).toBe(3000);
  });

  it("names the invalid variable without printing its value", () => {
    expect(() => loadEnv({ DATABASE_URL: "not-a-url-hunter2" })).toThrow(
      /^Missing or invalid environment variables: DATABASE_URL$/,
    );
  });
});
