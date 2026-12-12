import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SystemBanner from "@/components/SystemBanner";

describe("SystemBanner (Task 1)", () => {
  it("hides top bar when status is operational and shows conditional message on outage/degraded", () => {
    const { container, rerender } = render(<SystemBanner appName="PulseWorks" environment="development" status="operational" />);
    expect(container.firstChild).toBeNull();

    rerender(<SystemBanner appName="PulseWorks" environment="development" status="degraded" />);
    expect(screen.getByRole("status")).toHaveTextContent(/slower than usual/i);

    rerender(<SystemBanner appName="PulseWorks" environment="production" status="outage" />);
    expect(screen.getByRole("status")).toHaveTextContent(/Can't connect to the server/i);
    expect(screen.getByRole("status")).toHaveTextContent(/Live version/i);
  });

  it("renders footer variant with app name, environment, status, and live timestamp", () => {
    render(<SystemBanner variant="footer" appName="PulseWorks" environment="development" status="operational" />);
    const el = screen.getByRole("status");
    expect(el).toHaveTextContent("PulseWorks is online");
    expect(el).toHaveTextContent("Test version");
    expect(el.querySelector("time")).not.toBeNull();
  });
});
