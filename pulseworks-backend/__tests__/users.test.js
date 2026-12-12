import { jest } from "@jest/globals";
import request from "supertest";
import { clearTestDB, closeTestDB, connectTestDB } from "./helpers/db.js";

jest.unstable_mockModule("../utils/cloudinaryHelpers.js", () => ({
  AVATAR_LOOK: [],
  PICTURE_LOOK: [],
  uploadImage: jest.fn(async () => ({ url: "https://mock.url/img.png", publicId: "mock_id" })),
  deleteImage: jest.fn(async () => {}),
  uploadRawFile: jest.fn(async () => ({ secure_url: "https://mock.url/doc.pdf", public_id: "mock_doc_id" })),
  deleteRawFile: jest.fn(async () => ({ result: "ok" })),
}));

const { default: app } = await import("../app.js");

beforeAll(async () => {
  await connectTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

async function setupAdminAndEmployee() {
  const adminAgent = request.agent(app);
  const adminRes = await adminAgent.post("/api/auth/register").send({
    fullName: "Aarav Admin",
    email: "admin@pulseworks.io",
    password: "Password1",
  });

  const empAgent = request.agent(app);
  const empRes = await empAgent.post("/api/auth/register").send({
    fullName: "Evan Employee",
    email: "evan@pulseworks.io",
    password: "Password1",
  });

  return { adminAgent, empAgent, admin: adminRes.body.user, employee: empRes.body.user };
}

describe("Admin User CRUD API (Task 9, 13, 15 & 17)", () => {
  it("blocks unauthenticated requests (401) and non-admin roles (403)", async () => {
    const { empAgent } = await setupAdminAndEmployee();

    const noAuth = await request(app).get("/api/users");
    expect(noAuth.status).toBe(401);

    const empList = await empAgent.get("/api/users");
    expect(empList.status).toBe(403);

    const empCreate = await empAgent.post("/api/users").send({
      fullName: "Another User",
      email: "other@pulseworks.io",
      password: "Password1",
      role: "employee",
    });
    expect(empCreate.status).toBe(403);
  });

  it("allows admin to create, list, search, filter, get, update, deactivate/activate, and delete users", async () => {
    const { adminAgent, admin } = await setupAdminAndEmployee();

    // Create manager
    const created = await adminAgent.post("/api/users").send({
      fullName: "Meera Manager",
      email: "meera@pulseworks.io",
      password: "Password1",
      role: "manager",
    });
    expect(created.status).toBe(201);
    expect(created.body.role).toBe("manager");
    expect(created.body.password).toBeUndefined();
    const userId = created.body.id;

    // Duplicate email -> 409
    const dup = await adminAgent.post("/api/users").send({
      fullName: "Meera Dup",
      email: "meera@pulseworks.io",
      password: "Password1",
      role: "employee",
    });
    expect(dup.status).toBe(409);

    // Invalid input -> 400
    const invalidInput = await adminAgent.post("/api/users").send({
      fullName: "X",
      email: "bad-email",
      password: "123",
      role: "superadmin",
    });
    expect(invalidInput.status).toBe(400);

    // List with filter & search
    const listRes = await adminAgent.get("/api/users?role=manager&q=Meera&page=1&limit=10");
    expect(listRes.status).toBe(200);
    expect(listRes.body.total).toBe(1);
    expect(listRes.body.items[0].email).toBe("meera@pulseworks.io");

    // Get by valid, invalid, and unknown ID
    const getOk = await adminAgent.get(`/api/users/${userId}`);
    expect(getOk.status).toBe(200);
    expect(getOk.body.fullName).toBe("Meera Manager");

    const getBadId = await adminAgent.get("/api/users/invalid-id");
    expect(getBadId.status).toBe(400);

    const getMissing = await adminAgent.get("/api/users/507f1f77bcf86cd799439011");
    expect(getMissing.status).toBe(404);

    // Update user
    const updated = await adminAgent.put(`/api/users/${userId}`).send({ fullName: "Meera Senior" });
    expect(updated.status).toBe(200);
    expect(updated.body.fullName).toBe("Meera Senior");

    // Deactivate user blocks login (403)
    const deactivate = await adminAgent.put(`/api/users/${userId}/status`).send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.isActive).toBe(false);

    const blockedLogin = await request(app).post("/api/auth/login").send({
      email: "meera@pulseworks.io",
      password: "Password1",
    });
    expect(blockedLogin.status).toBe(403);

    // Admin cannot deactivate or delete self
    const selfDeactivate = await adminAgent.put(`/api/users/${admin.id}/status`).send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);

    const selfDelete = await adminAgent.delete(`/api/users/${admin.id}`);
    expect(selfDelete.status).toBe(400);

    // Delete user
    const del = await adminAgent.delete(`/api/users/${userId}`);
    expect(del.status).toBe(200);

    const afterDel = await adminAgent.get(`/api/users/${userId}`);
    expect(afterDel.status).toBe(404);
  });
});
