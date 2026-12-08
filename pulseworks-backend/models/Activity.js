import mongoose from "mongoose";

// One row per important event. Also used as the notification for every user in targetUsers.
const activitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true },                 // e.g. "task.created", "team.member_added"
    message: { type: String, required: true, maxlength: 300 },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    targetTeam: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null },
    entity: { type: String, default: "" },                  // user | team | project | task
    entityId: { type: String, default: "" },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);
activitySchema.index({ targetUsers: 1, createdAt: -1 });
activitySchema.index({ createdAt: -1 });
export default mongoose.model("Activity", activitySchema);
