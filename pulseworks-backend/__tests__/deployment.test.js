import { jest } from "@jest/globals";
import request from "supertest";

const origEnv = { ...process.env };

afterEach(() => {
  process.env = { ...origEnv };
  jest.resetModules();
});

describe("Production Deployment, HTTPS, CORS, and Cookie Security (Task 18)", () => {
  it("sets Secure and SameSite=None on HttpOnly cookies in production", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.COOKIE_SAMESITE;
    const { cookieOptions } = await import("../middleware/auth.js");
    const opts = cookieOptions();
    expect(opts.httpOnly).toBe(true);
    expect(opts.secure).toBe(true);
    expect(opts.sameSite).toBe("none");
  });

  it("enforces HTTPS redirect in production when x-forwarded-proto is http, and restricts CORS to CLIENT_URL", async () => {
    process.env.NODE_ENV = "production";
    process.env.CLIENT_URL = "https://pulseworks-app.vercel.app";
    process.env.JWT_SECRET = "prod-jwt-secret-key-min-16-chars";

    const { default: app } = await import("../app.js");

    const httpReq = await request(app)
      .get("/api/health")
      .set("Host", "pulseworks-api.onrender.com")
      .set("X-Forwarded-Proto", "http");
    expect(httpReq.status).toBe(301);
    expect(httpReq.headers.location).toBe("https://pulseworks-api.onrender.com/api/health");

    const allowedOrigin = await request(app)
      .get("/api/health")
      .set("X-Forwarded-Proto", "https")
      .set("Origin", "https://pulseworks-app.vercel.app");
    expect(allowedOrigin.status).toBe(200);
    expect(allowedOrigin.headers["access-control-allow-origin"]).toBe("https://pulseworks-app.vercel.app");
    expect(allowedOrigin.headers["strict-transport-security"]).toBeDefined();

    const blockedOrigin = await request(app)
      .get("/api/health")
      .set("X-Forwarded-Proto", "https")
      .set("Origin", "https://evil-site.com");
    expect(blockedOrigin.status).toBe(403);
  });
});
