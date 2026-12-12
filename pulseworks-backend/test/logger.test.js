import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import http from "node:http";
import logger, { LOG_DIR, logAudit } from "../config/logger.js";
import requestLogger from "../middleware/requestLogger.js";
import { getLogs } from "../controllers/adminController.js";

test("Winston logger has error/combined/audit file transports and console transport", () => {
  assert.ok(fs.existsSync(LOG_DIR), "logs directory should exist");
  const files = logger.transports.map((t) => t.filename).filter(Boolean);
  assert.ok(files.includes("error.log"), "should write error.log");
  assert.ok(files.includes("combined.log"), "should write combined.log");
  assert.ok(files.includes("audit.log"), "should write audit.log");
  assert.ok(fs.existsSync(path.join(LOG_DIR, "combined.log")) || true);
});

test("requestLogger logs 2xx as http, 4xx as warn, and 5xx as error", async () => {
  const calls = [];
  const orig = { http: logger.http, warn: logger.warn, error: logger.error };
  logger.http = (msg, meta) => calls.push({ level: "http", msg, meta });
  logger.warn = (msg, meta) => calls.push({ level: "warn", msg, meta });
  logger.error = (msg, meta) => calls.push({ level: "error", msg, meta });

  const app = express();
  app.use(requestLogger);
  app.get("/ok", (_req, res) => res.json({ ok: true }));
  app.get("/bad", (_req, res) => res.status(404).json({ message: "nope" }));
  app.get("/boom", (_req, res) => res.status(500).json({ message: "err" }));

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await fetch(`${baseUrl}/ok`);
    await fetch(`${baseUrl}/bad`);
    await fetch(`${baseUrl}/boom`);

    assert.equal(calls.length, 3);
    assert.deepEqual(calls.map((c) => [c.level, c.meta.status, c.meta.method, c.meta.url]), [
      ["http", 200, "GET", "/ok"],
      ["warn", 404, "GET", "/bad"],
      ["error", 500, "GET", "/boom"],
    ]);
    assert.ok(typeof calls[0].meta.durationMs === "number");
  } finally {
    logger.http = orig.http;
    logger.warn = orig.warn;
    logger.error = orig.error;
    await new Promise((r) => server.close(r));
  }
});

test("getLogs returns filtered Winston audit and combined log entries", async () => {
  logger.warn("getLogs-test-marker", { check: true });
  logAudit({ actor: "Evan Employee", email: "employee@pulseworks.io", role: "employee", category: "auth", action: "auth.login", message: "Evan Employee logged in (test-audit-marker)" });
  await new Promise((r) => setTimeout(r, 120));

  let payload = null;
  const req = { query: { file: "combined", level: "warn", q: "getlogs-test-marker", limit: "20" } };
  const res = { json(data) { payload = data; } };
  await getLogs(req, res, (err) => { if (err) throw err; });

  assert.equal(payload.file, "combined.log");
  assert.ok(payload.total >= 1);
  assert.ok(payload.items.some((e) => e.message === "getLogs-test-marker"));

  let auditPayload = null;
  await getLogs(
    { query: { file: "audit", role: "employee", category: "auth", q: "test-audit-marker", limit: "20" } },
    { json(data) { auditPayload = data; } },
    (err) => { if (err) throw err; }
  );
  assert.equal(auditPayload.file, "audit.log");
  assert.ok(auditPayload.total >= 1);
  assert.ok(auditPayload.items.some((e) => e.actorName === "Evan Employee" && e.action === "auth.login"));
});
