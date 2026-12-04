import mongoose, { Document } from "mongoose";

export interface IUser extends Document {
  fullName: string;
  email: string;
  password: string;
  adharPic: string;
  role: "VOLUNTEER" | "ADMIN";
}

const userSchema = new mongoose.Schema<IUser>(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, minlength: 6 },
    adharPic: { type: String, default: "" },
    role: { type: String, enum: ["VOLUNTEER", "ADMIN"], default: "VOLUNTEER" },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>("User", userSchema);