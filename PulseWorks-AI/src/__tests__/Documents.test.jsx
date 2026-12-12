import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Documents from "@/pages/Documents";
import * as documentService from "@/services/documentService";

vi.mock("@/services/documentService", () => ({
  fetchDocuments: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  askDocumentQuestion: vi.fn(),
}));

describe("Documents page (Task 20 RAG Q&A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches and renders uploaded documents", async () => {
    documentService.fetchDocuments.mockResolvedValue([
      {
        id: "doc-1",
        filename: "Q4-Roadmap.pdf",
        pageCount: 3,
        chunkCount: 7,
        fileSize: 2048,
      },
    ]);

    render(<Documents />);

    await waitFor(() => {
      expect(screen.getAllByText("Q4-Roadmap.pdf").length).toBeGreaterThan(0);
    });
    expect(screen.getByText(/3 pages · 7 chunks · 2.0 KB/i)).toBeInTheDocument();
  });

  it("validates empty upload and empty question submissions", async () => {
    documentService.fetchDocuments.mockResolvedValue([]);

    render(<Documents />);

    await waitFor(() => {
      expect(screen.getByText(/No PDF documents uploaded yet/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Upload & Index PDF/i }));
    expect(screen.getByText(/Please choose a PDF file to upload/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Ask AI/i }));
    expect(screen.getByText(/Enter a question about your uploaded documents/i)).toBeInTheDocument();
  });

  it("uploads a PDF and renders AI answer with sources", async () => {
    documentService.fetchDocuments.mockResolvedValue([]);
    documentService.uploadDocument.mockResolvedValue({
      id: "doc-2",
      filename: "Sprint-Plan.pdf",
      pageCount: 2,
      chunkCount: 4,
      fileSize: 4096,
    });
    documentService.askDocumentQuestion.mockResolvedValue({
      answer: "The release deadline is Friday.",
      model: "gemini-2.5-flash",
      sources: [
        {
          documentId: "doc-2",
          filename: "Sprint-Plan.pdf",
          chunkIndex: 0,
          score: 0.92,
          excerpt: "Release deadline is set for Friday at 5 PM.",
        },
      ],
    });

    render(<Documents />);

    await waitFor(() => {
      expect(documentService.fetchDocuments).toHaveBeenCalledTimes(1);
    });

    const fileInput = screen.getByLabelText(/Choose PDF file/i);
    const pdfFile = new File(["%PDF-1.4 mock"], "Sprint-Plan.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    fireEvent.click(screen.getByRole("button", { name: /Upload & Index PDF/i }));

    await waitFor(() => {
      expect(screen.getByText(/Indexed "Sprint-Plan.pdf" \(4 chunks\)/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Question/i), {
      target: { value: "When is the release deadline?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Ask AI/i }));

    await waitFor(() => {
      expect(screen.getByText("The release deadline is Friday.")).toBeInTheDocument();
    });
    expect(screen.getByText("gemini-2.5-flash")).toBeInTheDocument();
    expect(screen.getByText(/Sprint-Plan\.pdf · Chunk #1/i)).toBeInTheDocument();
    expect(screen.getByText(/Score 0\.92/i)).toBeInTheDocument();
    expect(screen.getByText(/Release deadline is set for Friday at 5 PM\./i)).toBeInTheDocument();
  });
});
