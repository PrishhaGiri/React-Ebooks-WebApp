import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  kind: { type: String, enum: ["wishlist", "library"], required: true, immutable: true },
  bookId: { type: Number, required: true, immutable: true, validate: value => Number.isSafeInteger(value) && value > 0 },
}, { timestamps: true });
schema.index({ userId: 1, kind: 1, bookId: 1 }, { unique: true });
export default mongoose.model("SavedBook", schema);
