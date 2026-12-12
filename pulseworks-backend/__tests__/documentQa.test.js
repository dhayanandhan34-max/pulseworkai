import { jest } from "@jest/globals";
import request from "supertest";
import { connectTestDB, clearTestDB, closeTestDB } from "./helpers/db.js";

process.env.GEMINI_API_KEY = "test-gemini-key";

const vectorStore = new Map();

jest.unstable_mockModule("../utils/cloudinaryHelpers.js", () => ({
  AVATAR_LOOK: [],
  PICTURE_LOOK: [],
  uploadImage: jest.fn(async () => ({
    secure_url: "https://res.cloudinary.com/demo/image/upload/v1/mock.jpg",
    public_id: "mock_img",
  })),
  deleteImage: jest.fn(async () => ({ result: "ok" })),
  uploadRawFile: jest.fn(async (_buffer, _folder, originalName) => ({
    url: `https://res.cloudinary.com/demo/raw/upload/v1/${encodeURIComponent(originalName)}`,
    publicId: `pulseworks/documents/mock_${Date.now()}`,
  })),
  deleteRawFile: jest.fn(async () => ({ result: "ok" })),
}));

jest.unstable_mockModule("../utils/pdfExtractor.js", () => ({
  extractPdfText: jest.fn(async () => ({
    text: "PulseWorks Q4 roadmap includes Pinecone vector search with strict tenantId isolation and GitHub Actions CI/CD.",
    pageCount: 2,
  })),
}));

jest.unstable_mockModule("../utils/geminiClient.js", () => ({
  generateText: jest.fn(async () => ({
    text: "The Q4 roadmap includes Pinecone vector search with tenantId isolation.",
    model: "gemini-2.5-flash",
    tokensUsed: 42,
  })),
  embedText: jest.fn(async () => [0.1, 0.2, 0.3, 0.4]),
  embedBatch: jest.fn(async (texts) => texts.map(() => [0.1, 0.2, 0.3, 0.4])),
}));

jest.unstable_mockModule("../config/pinecone.js", () => ({
  pineconeReady: () => true,
  upsertDocumentVectors: jest.fn(async (records) => {
    for (const rec of records) {
      vectorStore.set(rec.id, rec);
    }
    return records.map((r) => r.id);
  }),
  queryTenantVectors: jest.fn(async ({ tenantId, documentId, topK = 5 }) => {
    const matches = [];
    for (const rec of vectorStore.values()) {
      if (rec.metadata?.tenantId !== tenantId) continue;
      if (documentId && rec.metadata?.documentId !== documentId) continue;
      matches.push({
        id: rec.id,
        score: 0.94,
        metadata: rec.metadata,
      });
    }
    return matches.slice(0, topK);
  }),
  deleteDocumentVectors: jest.fn(async (ids) => {
    for (const id of ids) {
      vectorStore.delete(id);
    }
  }),
}));

const { default: app } = await import("../app.js");

const createAuthedAgent = async (fullName, email, password = "Password123!") => {
  const agent = request.agent(app);
  const res = await agent
    .post("/api/auth/register")
    .send({ fullName, email, password });
  if (res.status !== 201) {
    throw new Error(`Register failed with ${res.status}: ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body.user };
};

describe("Task 20: Document Upload & Pinecone Tenant-Filtered Q&A", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    vectorStore.clear();
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it("uploads a PDF, indexes chunks in Pinecone, lists documents, and answers questions", async () => {
    const { agent } = await createAuthedAgent("Alice Owner", "alice@pulseworks.io");

    const uploadRes = await agent
      .post("/api/files/upload")
      .attach("file", Buffer.from("%PDF-1.4\nMock PDF content"), {
        filename: "roadmap.pdf",
        contentType: "application/pdf",
      });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.filename).toBe("roadmap.pdf");
    expect(uploadRes.body.pageCount).toBe(2);
    expect(uploadRes.body.chunkCount).toBeGreaterThan(0);

    const docId = uploadRes.body.id;

    const listRes = await agent.get("/api/files");
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].id).toBe(docId);

    const askRes = await agent
      .post("/api/document-qa/ask")
      .send({
        question: "What does the Q4 roadmap include?",
        documentId: docId,
      });

    expect(askRes.status).toBe(200);
    expect(askRes.body.answer).toContain("Pinecone vector search");
    expect(askRes.body.model).toBe("gemini-2.5-flash");
    expect(Array.isArray(askRes.body.sources)).toBe(true);
    expect(askRes.body.sources.length).toBeGreaterThan(0);
    expect(askRes.body.sources[0].filename).toBe("roadmap.pdf");
  });

  it("rejects non-PDF uploads with 400", async () => {
    const { agent } = await createAuthedAgent("Alice Owner", "alice2@pulseworks.io");

    const res = await agent
      .post("/api/files/upload")
      .attach("file", Buffer.from("plain text"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });

    expect(res.status).toBe(400);
  });

  it("enforces tenant isolation across users and allows owner deletion", async () => {
    const alice = await createAuthedAgent("Alice Tenant", "tenant-a@pulseworks.io");
    const bob = await createAuthedAgent("Bob Tenant", "tenant-b@pulseworks.io");

    const uploadRes = await alice.agent
      .post("/api/files/upload")
      .attach("file", Buffer.from("%PDF-1.4\nSecret tenant A data"), {
        filename: "tenant-a.pdf",
        contentType: "application/pdf",
      });

    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.id;

    // Bob cannot see Alice's document in GET /api/files
    const bobList = await bob.agent.get("/api/files");
    expect(bobList.status).toBe(200);
    expect(bobList.body).toHaveLength(0);

    // Bob cannot query Alice's documentId
    const bobAsk = await bob.agent
      .post("/api/document-qa/ask")
      .send({ question: "Summarize tenant A data", documentId: docId });
    expect(bobAsk.status).toBe(403);

    // Bob cannot delete Alice's document
    const bobDelete = await bob.agent.delete(`/api/files/${docId}`);
    expect(bobDelete.status).toBe(403);

    // Alice can delete her own document
    const aliceDelete = await alice.agent.delete(`/api/files/${docId}`);
    expect(aliceDelete.status).toBe(200);

    const aliceListAfter = await alice.agent.get("/api/files");
    expect(aliceListAfter.status).toBe(200);
    expect(aliceListAfter.body).toHaveLength(0);
  });
});
