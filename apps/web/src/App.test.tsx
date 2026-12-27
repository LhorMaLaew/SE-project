import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderApp(fetchMock: typeof fetch) {
  vi.stubGlobal("fetch", fetchMock);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App />
    </QueryClientProvider>,
  );
}

describe("App", () => {
  it("shows that the system is ready", async () => {
    renderApp(async () => Response.json({ status: "ok", database: "up" }));
    expect(await screen.findByText("ระบบพร้อมใช้งาน")).toBeDefined();
  });

  it("shows a warning when the database is down", async () => {
    renderApp(async () => Response.json({ status: "error", database: "down" }, { status: 503 }));
    expect(await screen.findByText(/ระบบยังไม่พร้อมใช้งาน/)).toBeDefined();
  });

  it("shows a warning when the API cannot be reached", async () => {
    renderApp(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await screen.findByText(/ระบบยังไม่พร้อมใช้งาน/)).toBeDefined();
  });
});
