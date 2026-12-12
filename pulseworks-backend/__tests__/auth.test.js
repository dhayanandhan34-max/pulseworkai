import { jest } from "@jest/globals";
import request from "supertest";
import { clearTestDB, closeTestDB, connectTestDB } from "./helpers/db.js";

// Mock Cloudinary operations before importing app.js
const mockUploadImage = jest.fn(async () => ({
  url: "https://res.cloudinary.com/demo/image/upload/v1/pulseworks/avatars/mock.png",
  publicId: "pulseworks/avatars/mock_id",
}));
const mockDeleteImage = jest.fn(async () => {});

jest.unstable_mockModule("../utils/cloudinaryHelpers.js", () => ({
  AVATAR_LOOK: [],
  PICTURE_LOOK: [],
  uploadImage: mockUploadImage,
  deleteImage: mockDeleteImage,
  uploadRawFile: jest.fn(async () => ({ secure_url: "https://mock.url/doc.pdf", public_id: "mock_doc_id" })),
  deleteRawFile: jest.fn(async () => ({ result: "ok" })),
}));

const { default: app } = await import("../app.js");
const { signToken } = await import("../middleware/auth.js");
const { default: User } = await import("../models/User.js");

beforeAll(async () => {
  await connectTestDB();
});

beforeEach(async () => {
  await clearTestDB();
  jest.clearAllMocks();
});

afterAll(async () => {
  await closeTestDB();
});

describe("Auth API (Task 12, 13 & 17)", () => {
  it("registers the first user as admin, hashes password, sets HttpOnly cookie, and assigns employee to subsequent users", async () => {
    const first = await request(app).post("/api/auth/register").send({
      fullName: "Aarav Admin",
      email: "admin@pulseworks.io",
      password: "Password1",
    });
    expect(first.status).toBe(201);
    expect(first.body.user.role).toBe("admin");
    expect(first.body.user.password).toBeUndefined();
    expect(first.headers["set-cookie"]?.[0]).toMatch(/pw_token=.*HttpOnly/i);

    const saved = await User.findOne({ email: "admin@pulseworks.io" }).select("+password");
    expect(saved.password).not.toBe("Password1");
    expect(saved.password.startsWith("$2")).toBe(true);

    const second = await request(app).post("/api/auth/register").send({
      fullName: "Evan Employee",
      email: "evan@pulseworks.io",
      password: "Password1",
    });
    expect(second.status).toBe(201);
    expect(second.body.user.role).toBe("employee");
  });

  it("rejects weak password, duplicate email, and extra fields on register", async () => {
    await request(app).post("/api/auth/register").send({
      fullName: "Aarav Admin",
      email: "admin@pulseworks.io",
      password: "Password1",
    });

    const weak = await request(app).post("/api/auth/register").send({
      fullName: "Bad Pass",
      email: "bad@pulseworks.io",
      password: "abc",
    });
    expect(weak.status).toBe(400);

    const dup = await request(app).post("/api/auth/register").send({
      fullName: "Dup User",
      email: "admin@pulseworks.io",
      password: "Password1",
    });
    expect(dup.status).toBe(409);

    const extra = await request(app).post("/api/auth/register").send({
      fullName: "Sneaky User",
      email: "sneaky@pulseworks.io",
      password: "Password1",
      role: "admin",
    });
    expect(extra.status).toBe(400);
  });

  it("logs in with valid credentials, blocks wrong password and NoSQL injection, and supports /me + logout", async () => {
    await request(app).post("/api/auth/register").send({
      fullName: "Aarav Admin",
      email: "admin@pulseworks.io",
      password: "Password1",
    });

    const badPass = await request(app).post("/api/auth/login").send({
      email: "admin@pulseworks.io",
      password: "WrongPassword1",
    });
    expect(badPass.status).toBe(401);

    const nosql = await request(app).post("/api/auth/login").send({
      email: { $gt: "" },
      password: "Password1",
    });
    expect(nosql.status).toBe(400);

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/auth/login").send({
      email: "admin@pulseworks.io",
      password: "Password1",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe("admin@pulseworks.io");

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("admin@pulseworks.io");

    const bearer = signToken(loginRes.body.user);
    const meBearer = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${bearer}`);
    expect(meBearer.status).toBe(200);

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get("/api/auth/me");
    expect(afterLogout.status).toBe(401);
  });

  it("returns 401 when unauthenticated or using invalid token on /api/auth/me", async () => {
    const missing = await request(app).get("/api/auth/me");
    expect(missing.status).toBe(401);

    const invalid = await request(app).get("/api/auth/me").set("Authorization", "Bearer invalid.jwt.token");
    expect(invalid.status).toBe(401);
  });

  it("uploads and deletes profile image using mocked Cloudinary and rejects invalid file types", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      fullName: "Aarav Admin",
      email: "admin@pulseworks.io",
      password: "Password1",
    });

    const badType = await agent
      .post("/api/auth/profile-image")
      .attach("image", Buffer.from("not an image"), { filename: "notes.txt", contentType: "text/plain" });
    expect(badType.status).toBe(400);
    expect(mockUploadImage).not.toHaveBeenCalled();

    const okUpload = await agent
      .post("/api/auth/profile-image")
      .attach("image", Buffer.from([0x89, 0x50, 0x4e, 0x47]), { filename: "avatar.png", contentType: "image/png" });
    expect(okUpload.status).toBe(200);
    expect(mockUploadImage).toHaveBeenCalledTimes(1);
    expect(okUpload.body.user.avatarUrl).toContain("res.cloudinary.com");

    const delRes = await agent.delete("/api/auth/profile-image");
    expect(delRes.status).toBe(200);
    expect(mockDeleteImage).toHaveBeenCalledWith("pulseworks/avatars/mock_id");
    expect(delRes.body.user.avatarUrl).toBe("");
  });
});
