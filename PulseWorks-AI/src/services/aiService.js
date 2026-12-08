import { db } from "./http";

// The browser only talks to OUR backend. The backend talks to Google with the secret key.
export const getAiStatus = () => db.get("/ai/status").then((r) => r.data);

// Summary of one task. It is saved on the task, and asking again is free (cached) unless refresh is true.
export const summarizeTask = (id, refresh = false) =>
  db.post(`/ai/tasks/${id}/summary`, null, { params: refresh ? { refresh: "true" } : {} }).then((r) => r.data);

// Direct AI Task Auto-Summarizer endpoint (Task 14: POST /api/ai/summarize)
export const summarizeDescription = (description, title = "") =>
  db.post("/ai/summarize", { title, description }).then((r) => r.data);

// Short overview of everything that is still open
export const summarizeWorkload = () => db.post("/ai/workload-summary").then((r) => r.data);

// The AI assistant. history is the last few messages so it can follow the conversation.
export const askAssistant = (message, history = []) => db.post("/ai/chat", { message, history }).then((r) => r.data);

// "Write it for me" button on the task form
export const describeTask = (title) => db.post("/ai/describe", { title }).then((r) => r.data);
