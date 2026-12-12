import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TaskForm from "@/components/TaskForm";

vi.mock("@/context/DataContext", () => ({
  useData: () => ({
    people: [{ id: "u1", fullName: "Evan Employee", role: "employee" }],
    projects: [],
  }),
}));

vi.mock("@/hooks/useAiStatus", () => ({
  useAiStatus: () => ({ loading: false, enabled: false, limits: null }),
}));

describe("TaskForm (Tasks 3 & 4)", () => {
  it("blocks empty submission and shows Zod validation errors", async () => {
    const onSubmit = vi.fn();
    render(
      <MemoryRouter>
        <TaskForm heading="Task details" submitLabel="Create Task" onSubmit={onSubmit} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: "Create Task" }));

    await waitFor(() => {
      expect(screen.getByText(/Give the task a title/i)).toBeInTheDocument();
      expect(screen.getByText(/Add a short description/i)).toBeInTheDocument();
      expect(screen.getByText(/Choose who will do this task/i)).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits collected form values when all fields are valid", async () => {
    const onSubmit = vi.fn();
    render(
      <MemoryRouter>
        <TaskForm heading="Task details" submitLabel="Create Task" allowPast onSubmit={onSubmit} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Task title/i), { target: { value: "Verify Winston logging" } });
    fireEvent.change(screen.getByLabelText(/Description/i), { target: { value: "Check combined.log and error.log outputs" } });
    fireEvent.change(screen.getByLabelText(/Assigned to/i), { target: { value: "u1" } });
    fireEvent.change(screen.getByLabelText(/Priority/i), { target: { value: "High" } });
    fireEvent.change(screen.getByLabelText(/Status/i), { target: { value: "Pending" } });
    fireEvent.change(screen.getByLabelText(/Due date/i), { target: { value: "2027-01-20" } });

    fireEvent.click(screen.getByRole("button", { name: "Create Task" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      title: "Verify Winston logging",
      assigneeId: "u1",
      priority: "High",
      status: "Pending",
      dueDate: "2027-01-20",
    });
  });
});
