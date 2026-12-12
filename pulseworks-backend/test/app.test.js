import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app.js";

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test("Helmet headers, CORS restriction, Task 8 demo employees, and protected AI summarize route", async () => {
  const { server, baseUrl } = await startServer();
  try {
    // 1. Health + Helmet security headers
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.ok(health.headers.get("x-content-type-options"));
    assert.ok(health.headers.get("content-security-policy"));
    assert.equal(health.headers.get("x-powered-by"), null);

    // 2. CORS allowed vs blocked origin
    const allowed = await fetch(`${baseUrl}/api/health`, { headers: { Origin: "http://localhost:5173" } });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");

    const blocked = await fetch(`${baseUrl}/api/health`, { headers: { Origin: "http://evil.com" } });
    assert.equal(blocked.status, 403);

    // 3. Task 8 in-memory employees CRUD
    const listRes = await fetch(`${baseUrl}/api/demo/employees`);
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.ok(Array.isArray(listData) && listData.length >= 3);

    const badId = await fetch(`${baseUrl}/api/demo/employees/abc`);
    assert.equal(badId.status, 400);

    const createRes = await fetch(`${baseUrl}/api/demo/employees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Person", email: "test.person@pulseworks.io", role: "QA", department: "Engineering", phone: "" }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.name, "Test Person");

    const delRes = await fetch(`${baseUrl}/api/demo/employees/${created.id}`, { method: "DELETE" });
    assert.equal(delRes.status, 200);

    // 4. Protected routes require JWT authentication (401 without cookie or Bearer token)
    for (const [method, path] of [
      ["GET", "/api/auth/me"],
      ["GET", "/api/users"],
      ["GET", "/api/teams"],
      ["GET", "/api/projects"],
      ["GET", "/api/tasks"],
      ["GET", "/api/dashboard"],
      ["GET", "/api/activities"],
      ["GET", "/api/notifications"],
      ["GET", "/api/logs"],
      ["GET", "/api/files"],
      ["POST", "/api/ai/summarize"],
      ["POST", "/api/document-qa/ask"],
    ]) {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(method === "POST" ? { body: JSON.stringify({ description: "Test description" }) } : {}),
      });
      assert.equal(res.status, 401, `${method} ${path} should return 401 without auth`);
    }
  } finally {
    await new Promise((r) => server.close(r));
  }
});
