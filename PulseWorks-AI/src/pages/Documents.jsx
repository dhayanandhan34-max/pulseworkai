import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, MessageSquare, Sparkles, Trash2, Upload } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, Textarea } from "@/components/ui/input";
import {
  askDocumentQuestion,
  deleteDocument,
  fetchDocuments,
  uploadDocument,
} from "@/services/documentService";

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docError, setDocError] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const fileInputRef = useRef(null);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [selectedDocId, setSelectedDocId] = useState("");
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [qaError, setQaError] = useState("");
  const [qaResult, setQaResult] = useState(null);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const items = await fetchDocuments();
      setDocuments(Array.isArray(items) ? items : []);
      setDocError("");
    } catch (e) {
      setDocError(e.friendlyMessage || "Could not load uploaded documents.");
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setUploadError("");
    setUploadNotice("");
    if (file && !file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setSelectedFile(null);
      setUploadError("Only PDF files (.pdf) are supported.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please choose a PDF file to upload.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadNotice("");
    try {
      const created = await uploadDocument(selectedFile);
      setDocuments((prev) => [created, ...prev]);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setUploadNotice(
        `Indexed "${created.filename}" (${created.chunkCount || 0} chunks).`
      );
      if (created?.id) setSelectedDocId(created.id);
    } catch (err) {
      setUploadError(err.friendlyMessage || "Failed to upload and index PDF.");
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await deleteDocument(targetId);
      setDocuments((prev) => prev.filter((d) => d.id !== targetId));
      if (selectedDocId === targetId) setSelectedDocId("");
    } catch (err) {
      setDocError(err.friendlyMessage || "Could not delete document.");
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setQaError("Enter a question about your uploaded documents.");
      return;
    }

    setAsking(true);
    setQaError("");
    try {
      const res = await askDocumentQuestion(trimmed, selectedDocId);
      setQaResult(res);
    } catch (err) {
      setQaError(err.friendlyMessage || "Could not get an answer right now.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold text-brand-deep">
          <FileText size={26} className="text-brand" /> Document Q&amp;A
        </h1>
        <p className="mt-1 text-ink/70">
          Upload PDF attachments and ask AI questions grounded in your tenant-isolated Pinecone vector index.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <Upload size={18} className="text-brand" /> Upload PDF Attachment
            </h2>
            <p className="mt-1 text-sm text-ink/60">
              Text is extracted, split into overlapping chunks, embedded, and stored per tenant.
            </p>
          </div>

          <form onSubmit={handleUpload} className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Choose PDF file"
              onChange={handleFileChange}
              className="block w-full rounded-md border border-line bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-deep hover:file:bg-brand-soft/80"
            />
            {uploadError && (
              <p role="alert" className="text-sm text-danger">
                {uploadError}
              </p>
            )}
            {uploadNotice && (
              <p className="text-sm font-medium text-brand-deep">
                {uploadNotice}
              </p>
            )}
            <Button type="submit" disabled={uploading}>
              {uploading ? "Uploading & Indexing..." : "Upload & Index PDF"}
            </Button>
          </form>

          <div className="border-t border-line pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Your Indexed Documents ({documents.length})
              </h3>
            </div>

            {docError && (
              <p role="alert" className="text-sm text-danger">
                {docError}
              </p>
            )}

            {loadingDocs ? (
              <p className="text-sm text-ink/60">Loading documents...</p>
            ) : documents.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line p-4 text-sm text-ink/60">
                No PDF documents uploaded yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line bg-cream/40 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {doc.filename}
                      </p>
                      <p className="text-xs text-ink/60">
                        {doc.pageCount || 1} page{doc.pageCount === 1 ? "" : "s"} ·{" "}
                        {doc.chunkCount || 0} chunks · {formatBytes(doc.fileSize)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${doc.filename}`}
                      onClick={() => setDeleteTarget(doc)}
                      className="text-danger hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card className="p-6 space-y-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <MessageSquare size={18} className="text-brand" /> Ask a Question
            </h2>
            <p className="mt-1 text-sm text-ink/60">
              Query across all of your PDFs or scope your question to a single document.
            </p>
          </div>

          <form onSubmit={handleAsk} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="doc-scope" className="text-sm font-medium text-ink">
                Document scope
              </label>
              <Select
                id="doc-scope"
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
              >
                <option value="">All uploaded documents</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.filename}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="doc-question" className="text-sm font-medium text-ink">
                Question
              </label>
              <Textarea
                id="doc-question"
                placeholder="e.g. What are the key deliverables or deadlines mentioned in this PDF?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>

            {qaError && (
              <p role="alert" className="text-sm text-danger">
                {qaError}
              </p>
            )}

            <Button type="submit" disabled={asking}>
              <Sparkles size={16} />
              {asking ? "Searching & Answering..." : "Ask AI"}
            </Button>
          </form>

          {qaResult && (
            <div className="border-t border-line pt-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-brand-deep">Answer</h3>
                {qaResult.model && <Badge variant="good">{qaResult.model}</Badge>}
              </div>
              <div className="rounded-lg border border-line bg-cream/50 p-4 text-sm whitespace-pre-wrap text-ink">
                {qaResult.answer}
              </div>

              {Array.isArray(qaResult.sources) && qaResult.sources.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-ink/60">
                    Sources ({qaResult.sources.length})
                  </h4>
                  <ul className="space-y-2">
                    {qaResult.sources.map((src, idx) => (
                      <li
                        key={`${src.documentId || "src"}-${src.chunkIndex ?? idx}-${idx}`}
                        className="rounded-lg border border-line bg-white p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">
                            {src.filename || "Document"} · Chunk #{(src.chunkIndex ?? 0) + 1}
                          </span>
                          {typeof src.score === "number" && (
                            <Badge variant="neutral">
                              Score {src.score.toFixed(2)}
                            </Badge>
                          )}
                        </div>
                        {src.excerpt && (
                          <p className="text-ink/70 leading-relaxed">{src.excerpt}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        message={`Remove "${deleteTarget?.filename || ""}" and its indexed vectors? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
