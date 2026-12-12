import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AiAutoSummarizer from "@/components/AiAutoSummarizer";
import * as aiService from "@/services/aiService";

vi.mock("@/hooks/useAiStatus", () => ({
  useAiStatus: () => ({ loading: false, enabled: true, limits: { maxMessage: 500 } }),
}));

vi.mock("@/services/aiService", () => ({
  summarizeDescription: vi.fn(),
}));

describe("AiAutoSummarizer (Task 14)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows validation error on empty input", async () => {
    render(<AiAutoSummarizer />);
    fireEvent.click(screen.getByRole("button", { name: /Generate Summary/i }));

    expect(await screen.findByText(/Please enter a task description to summarize/i)).toBeInTheDocument();
    expect(aiService.summarizeDescription).not.toHaveBeenCalled();
  });

  it("calls summarizeDescription and renders generated summary", async () => {
    aiService.summarizeDescription.mockResolvedValue({
      summary: "Finalize release notes and deploy the verified production build.",
    });

    render(<AiAutoSummarizer />);
    fireEvent.change(screen.getByLabelText(/Task title/i), { target: { value: "Release v1.2" } });
    fireEvent.change(screen.getByLabelText(/Task description/i), {
      target: { value: "Write release notes, run tests, and deploy to production." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Generate Summary/i }));

    await waitFor(() => {
      expect(screen.getByText(/Finalize release notes and deploy/i)).toBeInTheDocument();
    });
    expect(aiService.summarizeDescription).toHaveBeenCalledWith(
      "Write release notes, run tests, and deploy to production.",
      "Release v1.2"
    );
  });
});
