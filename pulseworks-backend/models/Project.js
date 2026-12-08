import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, default: "", maxlength: 500 },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    endDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ["Planning", "Active", "On Hold", "Completed"], default: "Planning" },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    teams: [{ type: mongoose.Schema.Types.ObjectId, ref: "Team" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);
projectSchema.set("toJSON", { transform: (_d, r) => { r.id = r._id.toString(); delete r._id; delete r.__v; return r; } });
export default mongoose.model("Project", projectSchema);
