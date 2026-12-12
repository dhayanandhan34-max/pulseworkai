import { Pinecone } from "@pinecone-database/pinecone";
import HttpError from "../utils/HttpError.js";

export const pineconeReady = () => Boolean(process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX);

let client = null;
function getIndex() {
  if (!pineconeReady()) {
    throw new HttpError(503, "Pinecone vector database is not configured. Add PINECONE_API_KEY and PINECONE_INDEX to .env.");
  }
  if (!client) client = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  return client.index(process.env.PINECONE_INDEX);
}

export async function upsertDocumentVectors(vectors) {
  if (!vectors?.length) return;
  const index = getIndex();
  const batchSize = 50;
  for (let i = 0; i < vectors.length; i += batchSize) {
    await index.upsert(vectors.slice(i, i + batchSize));
  }
}

export async function queryTenantVectors({ vector, tenantId, documentId = null, topK = 5 }) {
  const index = getIndex();
  const filter = {
    tenantId: { $eq: String(tenantId) },
    ...(documentId ? { documentId: { $eq: String(documentId) } } : {}),
  };
  const result = await index.query({
    vector,
    topK,
    filter,
    includeMetadata: true,
  });
  return result?.matches || [];
}

export async function deleteDocumentVectors(vectorIds) {
  if (!vectorIds?.length || !pineconeReady()) return;
  const index = getIndex();
  const batchSize = 100;
  for (let i = 0; i < vectorIds.length; i += batchSize) {
    await index.deleteMany(vectorIds.slice(i, i + batchSize));
  }
}
