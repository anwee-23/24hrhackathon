import mongoose, { Document } from "mongoose";

export interface IPendingUser extends Document {
  fullName: string;
  email: string;
  password: string;
  adharPic: string;
}

const pendingUserSchema = new mongoose.Schema<IPendingUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    adharPic: {
      type: String,
      default: "",
    },
  },
  { timestamps: true } // createdAt & updatedAt
);

const PendingUser = mongoose.model<IPendingUser>("PendingUser", pendingUserSchema);

export default PendingUser;