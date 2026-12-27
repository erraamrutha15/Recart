import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../app.js";

describe("ReCart Backend API", () => {
  it("should return 200 for root API", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("should return healthy status", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("healthy");
  });

  it("should return 404 for invalid routes", async () => {
    const response = await request(app)
      .get("/api/invalid");

    expect(response.status).toBe(404);
  });

  it("should allow the configured frontend", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");

    expect(response.status).toBe(200);

    expect(
      response.headers["access-control-allow-origin"]
    ).toBe("http://localhost:5173");
  });

  it("should reject unauthorized origins", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "https://example.com");

    expect(response.status).toBe(403);
  });
});