import mongoose from "mongoose";

function stripCredentials(_doc, ret) {
  delete ret.password;
  delete ret.passwordHash;
  return ret;
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  // Retain case-sensitive email matching for existing accounts in this phase.
  email: { type: String, required: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  // Legacy field exists solely to prevent accidental selection if a migration
  // has not finished. New accounts never write it.
  password: { type: String, select: false },
}, {
  timestamps: true,
  toJSON: { transform: stripCredentials },
  toObject: { transform: stripCredentials },
});

export default mongoose.model("User", userSchema);
