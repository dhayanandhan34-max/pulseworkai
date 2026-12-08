import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Task title is required"], trim: true, minlength: 5, maxlength: 80 },
    description: { type: String, required: [true, "Description is required"], trim: true, maxlength: 500 },
    assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: [true, "Assigned person is required"] },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium", required: true },
    dueDate: { type: String, required: [true, "Due date is required"], match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
    status: { type: String, enum: ["Pending", "In Progress", "In Review", "Completed"], default: "Pending", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    comments: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      userName: { type: String, default: "" },
      text: { type: String, required: true, maxlength: 500 },
      createdAt: { type: Date, default: Date.now },
    }],
    // Optional picture on Cloudinary
    attachmentUrl: { type: String, default: "" },
    attachmentId: { type: String, default: "" },
    // AI summary (written by the server through Gemini, never set by the client)
    aiSummary: { type: String, default: "" },
    aiSummaryHash: { type: String, default: "" },
    aiSummaryAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.set("toJSON", {
  transform: (_d, ret) => {
    ret.id = ret._id.toString();
    ret.assigneeId = ret.assigneeId?.toString();
    ret.project = ret.project ? ret.project.toString() : null;
    ret.createdBy = ret.createdBy ? ret.createdBy.toString() : null;
    ret.comments = (ret.comments || []).map((c) => ({ id: c._id.toString(), user: c.user.toString(), userName: c.userName, text: c.text, createdAt: c.createdAt }));
    delete ret._id; delete ret.__v; delete ret.attachmentId; delete ret.aiSummaryHash;
    return ret;
  },
});

export default mongoose.model("Task", taskSchema);
