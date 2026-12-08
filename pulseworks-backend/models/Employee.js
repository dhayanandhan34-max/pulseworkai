import mongoose from "mongoose";

// The people tasks are given to (the "Team" page).
const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, required: true, trim: true },
    department: { type: String, required: true },
    phone: { type: String, default: "" },
    photoUrl: { type: String, default: "" },
    photoId: { type: String, default: "" },
  },
  { timestamps: true }
);

employeeSchema.set("toJSON", {
  transform: (_d, ret) => {
    ret.id = ret._id.toString();
    delete ret._id; delete ret.__v; delete ret.photoId;
    return ret;
  },
});

export default mongoose.model("Employee", employeeSchema);
