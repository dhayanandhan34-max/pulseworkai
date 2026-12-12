import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import Logs from "@/pages/Logs";
import * as adminService from "@/services/adminService";

vi.mock("@/services/adminService", () => ({
  fetchLogs: vi.fn(),
}));

describe("Logs page (Admin)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches and renders employee audit log entries by default", async () => {
    adminService.fetchLogs.mockResolvedValue({
      file: "audit.log",
      total: 1,
      items: [
        {
          timestamp: "2026-12-09 13:05:00",
          level: "info",
          category: "auth",
          action: "auth.login",
          actorName: "Evan Employee",
          actorEmail: "employee@pulseworks.io",
          actorRole: "employee",
          message: "Evan Employee logged in",
        },
      ],
    });

    render(<Logs />);

    await waitFor(() => {
      expect(screen.getByText(/Evan Employee logged in/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Evan Employee")).toBeInTheDocument();
    expect(screen.getByText("(employee@pulseworks.io)")).toBeInTheDocument();
  });
});
