import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: [true, "Full name is required"], trim: true, minlength: 3, maxlength: 60 },
    email: {
      type: String, required: [true, "Email is required"], unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, "That email doesn't look right"],
    },
    // Stored as a bcrypt hash. "select: false" means queries do not return it unless asked.
    password: { type: String, required: [true, "Password is required"], select: false },
    role: { type: String, enum: ["admin", "manager", "employee"], default: "employee" },
    tenantId: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true }, // deactivated users cannot log in
    // Profile picture on Cloudinary (secure_url and public_id)
    avatarUrl: { type: String, default: "" },
    avatarId: { type: String, default: "" },
  },
  { timestamps: true }
);

// Hash the password every time it is set or changed. 12 salt rounds.
userSchema.pre("save", async function hash() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.checkPassword = function check(plain) { return bcrypt.compare(plain, this.password); };

// Never send the password hash or the Cloudinary id to the frontend
userSchema.set("toJSON", {
  transform: (_d, ret) => {
    ret.id = ret._id.toString();
    delete ret._id; delete ret.__v; delete ret.password; delete ret.avatarId;
    return ret;
  },
});

export default mongoose.model("User", userSchema);
