import { describe, it, expect } from "vitest";
import { makeEmployeeSchema, makeTaskSchema, projectSchema, teamSchema } from "@/lib/schemas";

describe("Frontend Zod schemas", () => {
  it("validates task form inputs and rejects past dates when allowPast is false", () => {
    const schema = makeTaskSchema({ allowPast: false });
    const bad = schema.safeParse({
      title: "Hi",
      description: "",
      assigneeId: "",
      priority: "Urgent",
      dueDate: "2000-01-01",
      status: "Pending",
    });
    expect(bad.success).toBe(false);

    const good = schema.safeParse({
      title: "Prepare deployment checklist",
      description: "Verify all environment variables and smoke tests",
      assigneeId: "user-1",
      priority: "High",
      dueDate: "2099-12-31",
      status: "Pending",
    });
    expect(good.success).toBe(true);
  });

  it("validates teamSchema and projectSchema date ordering", () => {
    expect(teamSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(teamSchema.safeParse({ name: "Platform Team", description: "Core" }).success).toBe(true);

    const badProject = projectSchema.safeParse({
      name: "Website Launch",
      startDate: "2027-05-10",
      endDate: "2027-05-01",
      status: "Active",
    });
    expect(badProject.success).toBe(false);

    const goodProject = projectSchema.safeParse({
      name: "Website Launch",
      startDate: "2027-05-01",
      endDate: "2027-05-10",
      status: "Active",
    });
    expect(goodProject.success).toBe(true);
  });

  it("blocks duplicate employee emails", () => {
    const empSchema = makeEmployeeSchema(["priya@pulseworks.io"]);
    const dup = empSchema.safeParse({
      name: "Priya Raman",
      email: "priya@pulseworks.io",
      role: "PM",
      department: "Operations",
      phone: "",
    });
    expect(dup.success).toBe(false);
  });
});
