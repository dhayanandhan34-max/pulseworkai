// Splits extracted document text into overlapping chunks for vector embeddings and RAG.
export function chunkText(rawText, { chunkSize = 800, overlap = 150, maxChunks = 80 } = {}) {
  const clean = String(rawText || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];

  const chunks = [];
  let start = 0;
  const step = Math.max(100, chunkSize - overlap);

  while (start < clean.length && chunks.length < maxChunks) {
    let end = Math.min(clean.length, start + chunkSize);
    if (end < clean.length) {
      const breakAt = Math.max(clean.lastIndexOf("\n", end), clean.lastIndexOf(". ", end), clean.lastIndexOf(" ", end));
      if (breakAt > start + Math.floor(chunkSize * 0.5)) end = breakAt + 1;
    }
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= clean.length) break;
    start = Math.max(start + step, end - overlap);
  }

  return chunks;
}
