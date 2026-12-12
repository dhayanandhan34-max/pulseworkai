import { PDFParse } from "pdf-parse";
import HttpError from "./HttpError.js";

// Extracts plain text and page count from an in-memory PDF buffer.
export async function extractPdfText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const text = String(result?.text || "").trim();
    const pageCount = Number(result?.total || result?.pages?.length || 0);
    return { text, pageCount };
  } catch (err) {
    throw new HttpError(400, `Could not read PDF text: ${err.message || "invalid PDF file"}`);
  } finally {
    await parser.destroy().catch(() => {});
  }
}
