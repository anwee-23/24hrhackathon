import { Request, Response } from "express";
import Report from "../models/Report.js";
import cloudinary from "../lib/cloudinary.js";
import { getIsMongoConnected } from "../lib/db.js";
import {
  AnimalType,
  CityType,
  generateObjectId,
  memoryStore,
  ReportStatus,
  StoredReport,
  VaccinationStatus,
} from "../lib/store.js";
import {
  extractTokenFromRequest,
  resolveUserFromToken,
} from "../middleware/auth.middleware.js";

const hasCloudinaryConfig = (): boolean => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

export const createReport = async (req: Request, res: Response) => {
  const {
    city,
    localAddress,
    landmark,
    animalType,
    animalCount,
    vaccinationStatus,
    description,
    image,
    latitude,
    longitude,
    reporterContact,
  } = req.body;

  try {
    if (
      typeof city !== "string" ||
      typeof localAddress !== "string" ||
      !localAddress.trim() ||
      typeof animalType !== "string" ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: "City, address, animal type and description are required",
      });
    }

    const validCities: CityType[] = ["BHUBANESWAR", "CUTTACK"];
    const validAnimals: AnimalType[] = ["DOG", "CAT", "COW", "OTHER"];
    const validVaccStatus: VaccinationStatus[] = [
      "UNVACCINATED",
      "VACCINATED",
      "UNKNOWN",
    ];

    if (!validCities.includes(city as CityType)) {
      return res.status(400).json({ message: "Invalid city" });
    }
    if (!validAnimals.includes(animalType as AnimalType)) {
      return res.status(400).json({ message: "Invalid animal type" });
    }
    const resolvedVaccination: VaccinationStatus = vaccinationStatus
      ? (vaccinationStatus as VaccinationStatus)
      : "UNKNOWN";
    if (!validVaccStatus.includes(resolvedVaccination)) {
      return res.status(400).json({ message: "Invalid vaccination status" });
    }

    const count = animalCount !== undefined ? Number(animalCount) : 1;
    if (!Number.isInteger(count) || count < 1) {
      return res
        .status(400)
        .json({ message: "Animal count must be 1 or more" });
    }

    let locationObj:
      | { type: "Point"; coordinates: [number, number] }
      | undefined;
    if (
      latitude !== undefined &&
      latitude !== "" &&
      longitude !== undefined &&
      longitude !== ""
    ) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      if (isNaN(lat) || isNaN(lng)) {
        return res
          .status(400)
          .json({ message: "Invalid location coordinates" });
      }
      locationObj = {
        type: "Point",
        coordinates: [lng, lat],
      };
    }

    let imageUrl = "";
    if (typeof image === "string" && image.trim()) {
      if (hasCloudinaryConfig() && image.startsWith("data:image/")) {
        try {
          const uploadResponse = await cloudinary.uploader.upload(image);
          imageUrl = uploadResponse.secure_url;
        } catch {
          imageUrl = image;
        }
      } else {
        imageUrl = image.trim();
      }
    }

    if (getIsMongoConnected()) {
      const newReport = new Report({
        city,
        localAddress: localAddress.trim(),
        landmark: typeof landmark === "string" ? landmark.trim() : undefined,
        animalType,
        animalCount: count,
        vaccinationStatus: resolvedVaccination,
        description: description.trim(),
        image: imageUrl,
        reporterContact:
          typeof reporterContact === "string"
            ? reporterContact.trim()
            : undefined,
        source: "WEB",
        location: locationObj,
      });

      const savedReport = await newReport.save();
      return res.status(201).json(savedReport);
    }

    const now = new Date().toISOString();
    const savedReport: StoredReport = {
      _id: generateObjectId(),
      city: city as CityType,
      localAddress: localAddress.trim(),
      landmark:
        typeof landmark === "string" && landmark.trim()
          ? landmark.trim()
          : undefined,
      location: locationObj,
      animalType: animalType as AnimalType,
      animalCount: count,
      vaccinationStatus: resolvedVaccination,
      description: description.trim(),
      image: imageUrl,
      status: "REPORTED",
      source: "WEB",
      reporterContact:
        typeof reporterContact === "string" && reporterContact.trim()
          ? reporterContact.trim()
          : undefined,
      createdAt: now,
      updatedAt: now,
    };

    memoryStore.reports.unshift(savedReport);
    return res.status(201).json(savedReport);
  } catch (error) {
    console.log("Error in createReport controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getReports = async (req: Request, res: Response) => {
  try {
    const {
      city,
      status,
      animalType,
      vaccinationStatus,
      page = "1",
      limit = "50",
    } = req.query;

    // Check if caller is an authenticated Volunteer or Admin to decide whether to include reporterContact PII
    const token = extractTokenFromRequest(req);
    const authenticatedUser = token ? await resolveUserFromToken(token) : null;

    const filter: Record<string, string> = {};
    if (typeof city === "string" && city) filter.city = city;
    if (typeof status === "string" && status) filter.status = status;
    if (typeof animalType === "string" && animalType)
      filter.animalType = animalType;
    if (typeof vaccinationStatus === "string" && vaccinationStatus)
      filter.vaccinationStatus = vaccinationStatus;

    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.min(Math.max(Number(limit) || 50, 1), 100);

    if (getIsMongoConnected()) {
      const [reports, total] = await Promise.all([
        Report.find(filter)
          .sort({ createdAt: -1 })
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum)
          .lean(),
        Report.countDocuments(filter),
      ]);

      const sanitized = reports.map((r) => ({
        ...r,
        reporterContact: authenticatedUser ? r.reporterContact : undefined,
      }));

      return res.status(200).json({
        reports: sanitized,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
      });
    }

    const filtered = memoryStore.reports.filter((r) => {
      if (filter.city && r.city !== filter.city) return false;
      if (filter.status && r.status !== filter.status) return false;
      if (filter.animalType && r.animalType !== filter.animalType) return false;
      if (
        filter.vaccinationStatus &&
        r.vaccinationStatus !== filter.vaccinationStatus
      )
        return false;
      return true;
    });

    const total = filtered.length;
    const startIdx = (pageNum - 1) * limitNum;
    const paged = filtered.slice(startIdx, startIdx + limitNum).map((r) => ({
      ...r,
      reporterContact: authenticatedUser ? r.reporterContact : undefined,
    }));

    return res.status(200).json({
      reports: paged,
      total,
      page: pageNum,
      totalPages: Math.max(Math.ceil(total / limitNum), 1),
    });
  } catch (error) {
    console.log("Error in getReports controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const assignReport = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { assignedTo } = req.body;

  try {
    const assigneeName =
      typeof assignedTo === "string" && assignedTo.trim()
        ? assignedTo.trim()
        : req.user?.fullName || "Field Volunteer";

    if (getIsMongoConnected()) {
      const report = await Report.findById(id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.status === "RESOLVED") {
        return res
          .status(400)
          .json({ message: "Resolved reports cannot be reassigned" });
      }
      report.status = "ASSIGNED";
      report.assignedTo = assigneeName;
      await report.save();
      return res.status(200).json(report);
    }

    const report = memoryStore.reports.find((r) => r._id === id);
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }
    if (report.status === "RESOLVED") {
      return res
        .status(400)
        .json({ message: "Resolved reports cannot be reassigned" });
    }

    report.status = "ASSIGNED" as ReportStatus;
    report.assignedTo = assigneeName;
    report.updatedAt = new Date().toISOString();

    return res.status(200).json(report);
  } catch (error) {
    console.log("Error in assignReport controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};