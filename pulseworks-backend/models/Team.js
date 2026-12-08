import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, minlength: 2, maxlength: 60 },
    description: { type: String, default: "", maxlength: 300 },
    leader: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);
teamSchema.set("toJSON", { transform: (_d, r) => { r.id = r._id.toString(); delete r._id; delete r.__v; return r; } });
export default mongoose.model("Team", teamSchema);
