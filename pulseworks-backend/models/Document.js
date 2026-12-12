import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, trim: true, maxlength: 180 },
    fileUrl: { type: String, required: true },
    publicId: { type: String, default: "" },
    fileSize: { type: Number, required: true },
    mimeType: { type: String, default: "application/pdf" },
    pageCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    vectorIds: [{ type: String }],
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    tenantId: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

documentSchema.index({ tenantId: 1, createdAt: -1 });

documentSchema.set("toJSON", {
  transform: (_d, ret) => {
    ret.id = ret._id.toString();
    ret.uploadedBy = ret.uploadedBy?._id ? ret.uploadedBy : ret.uploadedBy?.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.publicId;
    delete ret.vectorIds;
    return ret;
  },
});

export default mongoose.model("Document", documentSchema);
