import test from "node:test";
import assert from "node:assert/strict";
import { ZodError } from "zod";
import sanitize from "../middleware/sanitize.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { authorize, cookieOptions, readToken, signToken } from "../middleware/auth.js";
import { addTokens, checkTokenBudget, limitAiBody, tokenBudget } from "../middleware/aiGuard.js";
import { errorHandler } from "../middleware/errorHandler.js";
import HttpError from "../utils/HttpError.js";
import {
  commentSchema,
  employeeSchema,
  loginSchema,
  projectSchema,
  registerSchema,
  taskSchema,
  teamSchema,
} from "../validators/schemas.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-at-least-16-chars";

test("validators: register, login, task, team, project, comment, employee", () => {
  assert.equal(registerSchema.parse({ fullName: "Aarav Admin", email: "AARAV@pulseworks.io", password: "Password1" }).email, "aarav@pulseworks.io");
  assert.throws(() => registerSchema.parse({ fullName: "Aarav", email: "a@b.com", password: "weak" }));
  assert.throws(() => registerSchema.parse({ fullName: "Aarav", email: "a@b.com", password: "Password1", role: "admin" })); // strict rejects extra role
  assert.ok(loginSchema.parse({ email: "a@b.com", password: "x" }));

  const task = taskSchema.parse({
    title: "Deploy release",
    description: "Run build and verify health endpoint",
    assigneeId: "507f1f77bcf86cd799439011",
    priority: "High",
    dueDate: "2027-01-15",
    status: "Pending",
  });
  assert.equal(task.projectId, null);
  assert.throws(() => taskSchema.parse({ title: "Hi", description: "x", assigneeId: "1", priority: "High", dueDate: "2027-02-30", status: "Pending" }));

  assert.ok(teamSchema.parse({ name: "Core Team", description: "API squad" }));
  assert.throws(() => projectSchema.parse({ name: "Launch", startDate: "2027-05-10", endDate: "2027-05-01" }));
  assert.ok(projectSchema.parse({ name: "Launch", startDate: "2027-05-01", endDate: "2027-05-10", status: "Active" }));
  assert.ok(commentSchema.parse({ text: "Looks good" }));
  assert.ok(employeeSchema.parse({ name: "Priya Raman", email: "priya@pulseworks.io", role: "PM", department: "Operations", phone: "9840012345" }));
});

test("sanitize middleware strips NoSQL operators and HTML while keeping passwords intact", () => {
  const req = {
    body: {
      email: { $gt: "", "a.b": "bad" },
      title: "<script>alert(1)</script>Task Title",
      password: "P@ss<123>!",
    },
    query: { q: "<b>search</b>\0" },
    params: { id: "123" },
  };
  let nextCalled = false;
  sanitize(req, {}, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.deepEqual(req.body.email, {});
  assert.equal(req.body.title, "alert(1)Task Title");
  assert.equal(req.body.password, "P@ss<123>!");
  assert.equal(req.query.q, "search");
});

test("auth middleware: signToken, readToken (cookie & Bearer), cookieOptions, authorize RBAC", () => {
  const token = signToken({ id: "u123", role: "manager" });
  assert.equal(readToken({ cookies: { pw_token: token }, headers: {} }), token);
  assert.equal(readToken({ cookies: {}, headers: { authorization: `Bearer ${token}` } }), token);
  assert.equal(cookieOptions().httpOnly, true);

  let passed = false;
  authorize("admin", "manager")({ user: { role: "manager" } }, {}, (err) => {
    if (!err) passed = true;
  });
  assert.equal(passed, true);

  let deniedErr = null;
  authorize("admin")({ user: { role: "employee" } }, {}, (err) => { deniedErr = err; });
  assert.equal(deniedErr.status, 403);
});

test("validateObjectId rejects invalid IDs and accepts valid 24-hex ObjectIds", () => {
  let err1 = null;
  validateObjectId({}, {}, (e) => { err1 = e; }, "not-an-id");
  assert.equal(err1.status, 400);

  let err2 = "untouched";
  validateObjectId({}, {}, (e) => { err2 = e; }, "507f1f77bcf86cd799439011");
  assert.equal(err2, undefined);
});

test("aiGuard enforces request body size and per-user token budget", () => {
  let errSize = null;
  limitAiBody({ headers: { "content-length": "99999" } }, {}, (e) => { errSize = e; });
  assert.equal(errSize.status, 413);

  const uid = "guard-test-user";
  const initial = tokenBudget(uid);
  addTokens(uid, initial.limit + 10);
  let errBudget = null;
  checkTokenBudget({ user: { id: uid } }, {}, (e) => { errBudget = e; });
  assert.equal(errBudget.status, 429);
});

test("errorHandler maps errors to expected HTTP statuses without leaking internals", () => {
  const capture = () => {
    const out = { status: 0, body: null };
    return {
      out,
      res: {
        status(s) { out.status = s; return this; },
        json(b) { out.body = b; return this; },
      },
    };
  };

  let zErr;
  try { loginSchema.parse({ email: "bad", password: "" }); } catch (e) { zErr = e; }
  assert.ok(zErr instanceof ZodError);
  const c1 = capture();
  errorHandler(zErr, { method: "POST", originalUrl: "/api/auth/login" }, c1.res, () => {});
  assert.equal(c1.out.status, 400);

  const c2 = capture();
  errorHandler({ code: "LIMIT_FILE_SIZE" }, { method: "POST", originalUrl: "/api/auth/profile-image" }, c2.res, () => {});
  assert.equal(c2.out.status, 400);

  const c3 = capture();
  errorHandler({ code: 11000 }, { method: "POST", originalUrl: "/api/users" }, c3.res, () => {});
  assert.equal(c3.out.status, 409);

  const c4 = capture();
  errorHandler(new HttpError(403, "Forbidden action"), { method: "GET", originalUrl: "/api/users" }, c4.res, () => {});
  assert.equal(c4.out.status, 403);
  assert.equal(c4.out.body.message, "Forbidden action");

  const c5 = capture();
  errorHandler(new Error("internal db secret"), { method: "GET", originalUrl: "/api/tasks" }, c5.res, () => {});
  assert.equal(c5.out.status, 500);
  assert.equal(c5.out.body.message, "Something went wrong on the server.");
});
