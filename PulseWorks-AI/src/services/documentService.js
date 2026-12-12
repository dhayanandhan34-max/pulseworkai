import { db } from "./http";

export const fetchDocuments = () => db.get("/files").then((r) => r.data);

export const uploadDocument = (file) => {
  const form = new FormData();
  form.append("file", file);
  return db
    .post("/files/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
    })
    .then((r) => r.data);
};

export const deleteDocument = (id) =>
  db.delete(`/files/${id}`).then((r) => r.data);

export const askDocumentQuestion = (question, documentId = "") =>
  db
    .post(
      "/document-qa/ask",
      {
        question,
        ...(documentId ? { documentId } : {}),
      },
      { timeout: 60000 }
    )
    .then((r) => r.data);
