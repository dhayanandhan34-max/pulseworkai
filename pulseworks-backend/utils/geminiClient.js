import { aiReady, geminiConfig } from "../config/gemini.js";
import HttpError from "./HttpError.js";
import logger from "../config/logger.js";

// Calls Google's generateContent API and returns { text, model }.
// Errors are turned into short, safe messages. Google's raw error text and the API key never reach the user.
export async function generateText({ system, prompt, maxOutputTokens = 400 }) {
  if (!aiReady()) throw new HttpError(503, "AI is not set up yet. Ask the admin to add the Gemini key.");
  const { apiKey, models, baseUrl, timeoutMs } = geminiConfig();
  let lastError = new HttpError(502, "The AI service did not answer.");

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens },
        }),
      });
    } catch (e) {
      clearTimeout(timer);
      lastError = new HttpError(504, e.name === "AbortError" ? "The AI took too long to answer. Please try again." : "Could not reach the AI service. Please try again.");
      continue; // try the next model
    }
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.promptFeedback?.blockReason) throw new HttpError(422, "The AI could not summarize this text (its safety filter blocked it).");
      const candidate = data.candidates?.[0];
      const text = (candidate?.content?.parts || []).map((p) => p.text || "").join("").trim();
      if (candidate?.finishReason === "SAFETY") throw new HttpError(422, "The AI could not summarize this text (its safety filter blocked it).");
      if (!text) { lastError = new HttpError(502, "The AI sent an empty answer. Please try again."); continue; }
      return { text, model, tokens: data.usageMetadata?.totalTokenCount ?? Math.ceil((prompt.length + system.length + text.length) / 4) };
    }

    // Log the real reason for the developer (first 300 characters, never the key)
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    logger.warn(`Gemini ${model} answered ${res.status}`, { model, status: res.status, detail });

    if (res.status === 404) { lastError = new HttpError(502, "The AI model name is not available. Check GEMINI_MODEL in .env."); continue; }
    if (res.status === 429 || res.status === 503) { lastError = new HttpError(503, "The AI service is busy right now. Please try again in a minute."); continue; }
    if (res.status === 401 || res.status === 403) throw new HttpError(502, "The AI key is not valid or not allowed. Ask the admin to check GEMINI_API_KEY.");
    throw new HttpError(502, "The AI service rejected the request.");
  }
  throw lastError;
}

// Generates a vector embedding for a single text string via Gemini embedContent.
export async function embedText(text) {
  if (!aiReady()) throw new HttpError(503, "AI is not set up yet. Ask the admin to add the Gemini key.");
  const { apiKey, embeddingModels, baseUrl, timeoutMs } = geminiConfig();
  let lastError = new HttpError(502, "Could not generate text embeddings.");

  for (const model of embeddingModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:embedContent`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text: String(text || "").slice(0, 4000) }] },
          outputDimensionality: 768,
        }),
      });
    } catch (e) {
      clearTimeout(timer);
      lastError = new HttpError(504, e.name === "AbortError" ? "Embedding request timed out." : "Could not reach embedding service.");
      continue;
    }
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const values = data.embedding?.values;
      if (Array.isArray(values) && values.length > 0) return { values, model };
      lastError = new HttpError(502, "Embedding service returned an empty vector.");
      continue;
    }

    const detail = (await res.text().catch(() => "")).slice(0, 200);
    logger.warn(`Gemini embed ${model} answered ${res.status}`, { model, status: res.status, detail });
    if (res.status === 404) { lastError = new HttpError(502, "Embedding model name is not available."); continue; }
    if (res.status === 401 || res.status === 403) throw new HttpError(502, "The AI key is not valid or not allowed.");
    if (res.status === 429 || res.status === 503) { lastError = new HttpError(503, "Embedding service is busy. Please try again."); continue; }
    throw new HttpError(502, "Embedding service rejected the request.");
  }
  throw lastError;
}

// Embeds many chunks in a single Gemini batchEmbedContents call (up to 100 per request) to avoid 429 rate limits.
export async function embedBatch(texts) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  if (!aiReady()) throw new HttpError(503, "AI is not set up yet. Ask the admin to add the Gemini key.");

  const { apiKey, embeddingModels, baseUrl, timeoutMs } = geminiConfig();
  const out = [];

  for (let i = 0; i < texts.length; i += 100) {
    const slice = texts.slice(i, i + 100);
    let batchDone = false;
    let lastError = new HttpError(502, "Could not generate text embeddings.");

    for (const model of embeddingModels) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let res;
      try {
        res = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:batchEmbedContents`, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            requests: slice.map((t) => ({
              model: `models/${model}`,
              content: { parts: [{ text: String(t || "").slice(0, 4000) }] },
              outputDimensionality: 768,
            })),
          }),
        });
      } catch (e) {
        clearTimeout(timer);
        lastError = new HttpError(504, e.name === "AbortError" ? "Embedding request timed out." : "Could not reach embedding service.");
        continue;
      }
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const embeddings = Array.isArray(data.embeddings) ? data.embeddings.map((e) => e?.values) : [];
        if (embeddings.length === slice.length && embeddings.every((v) => Array.isArray(v) && v.length > 0)) {
          out.push(...embeddings);
          batchDone = true;
          break;
        }
        lastError = new HttpError(502, "Embedding service returned incomplete vectors.");
        continue;
      }

      const detail = (await res.text().catch(() => "")).slice(0, 200);
      logger.warn(`Gemini batchEmbed ${model} answered ${res.status}`, { model, status: res.status, detail });
      if (res.status === 404) { lastError = new HttpError(502, "Embedding model name is not available."); continue; }
      if (res.status === 401 || res.status === 403) throw new HttpError(502, "The AI key is not valid or not allowed.");
      if (res.status === 429 || res.status === 503) { lastError = new HttpError(503, "Embedding service is busy. Please try again."); continue; }
      throw new HttpError(502, "Embedding service rejected the request.");
    }

    if (!batchDone) throw lastError;
  }

  return out;
}
