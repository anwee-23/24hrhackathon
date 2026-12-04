import mongoose, { Document } from "mongoose";

export interface IReport extends Document {
  city: "BHUBANESWAR" | "CUTTACK";
  localAddress: string;
  landmark?: string;
  location?: { type: "Point"; coordinates: number[] }; // [lng, lat]
  animalType: "DOG" | "CAT" | "COW" | "OTHER";
  animalCount: number;
  vaccinationStatus: "UNVACCINATED" | "VACCINATED" | "UNKNOWN";
  description: string;
  image: string;
  status: "REPORTED" | "ASSIGNED" | "RESOLVED" | "REJECTED";
  assignedTo?: string;
  resolvedAt?: Date;
  source: "WEB" | "TWITTER";
  tweetId?: string;
  reporterHandle?: string;
  reporterContact?: string;
}

export interface IReport extends Document {
  // ...all the existing fields...
  reporterContact?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new mongoose.Schema<IReport>(
  {
    city: { type: String, enum: ["BHUBANESWAR", "CUTTACK"], required: true },
    localAddress: { type: String, required: true },
    landmark: { type: String },

    // GeoJSON point, optional until the map is integrated
    location: {
      type: { type: String, enum: ["Point"] },
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
    },

    animalType: { type: String, enum: ["DOG", "CAT", "COW", "OTHER"], required: true },
    animalCount: { type: Number, default: 1, min: 1 },
    vaccinationStatus: {
      type: String,
      enum: ["UNVACCINATED", "VACCINATED", "UNKNOWN"],
      default: "UNKNOWN",
    },
    description: { type: String, required: true, trim: true },
    image: { type: String, default: "" },

    status: {
      type: String,
      enum: ["REPORTED", "ASSIGNED", "RESOLVED", "REJECTED"],
      default: "REPORTED",
    },
    assignedTo: { type: String },
    resolvedAt: { type: Date },

    source: { type: String, enum: ["WEB", "TWITTER"], default: "WEB" },
    tweetId: { type: String },
    reporterHandle: { type: String },
    reporterContact: { type: String },
  },
  { timestamps: true }
);

reportSchema.index({ location: "2dsphere" });

reportSchema.index(
  { tweetId: 1 },
  { unique: true, partialFilterExpression: { tweetId: { $type: "string" } } }
);

reportSchema.index({ city: 1, status: 1 }); // dashboard filters

export default mongoose.model<IReport>("Report", reportSchema);