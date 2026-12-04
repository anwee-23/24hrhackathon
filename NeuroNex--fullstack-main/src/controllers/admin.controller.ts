import { Request, Response } from "express";
import mongoose from "mongoose";
import PendingUser from "../models/PendingUser.js";
import User from "../models/User.js";
import Report from "../models/Report.js";
import { getIsMongoConnected } from "../lib/db.js";
import { generateObjectId, memoryStore } from "../lib/store.js";

export const getPendingUsers = async (_req: Request, res: Response) => {
  try {
    if (getIsMongoConnected()) {
      const pendingUsers = await PendingUser.find()
        .select("-password")
        .sort({ createdAt: -1 });
      return res.status(200).json(pendingUsers);
    }

    const sanitized = memoryStore.pendingUsers.map(
      ({ password: _pw, ...rest }) => rest
    );
    return res.status(200).json(sanitized);
  } catch (error) {
    console.log("Error in getPendingUsers controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getApprovedVolunteers = async (_req: Request, res: Response) => {
  try {
    if (getIsMongoConnected()) {
      const users = await User.find({ role: "VOLUNTEER" })
        .select("-password -adharPic")
        .sort({ createdAt: -1 });
      return res.status(200).json(users);
    }

    const memVolunteers = memoryStore.users
      .filter((u) => u.role === "VOLUNTEER")
      .map(({ password: _pw, adharPic: _idPic, ...rest }) => rest);

    return res.status(200).json([
      ...memVolunteers,
      ...memoryStore.fieldRoster.map((r) => ({
        _id: r._id,
        fullName: r.fullNameDisplay || r.fullName,
        email: r.fullName.includes("@")
          ? r.fullName
          : `${r.fullName.toLowerCase().replace(/[^a-z]/g, ".")}@praniseva.org`,
        role: r.role,
        city: r.city,
        wardZone: r.wardZone,
        specialization: r.specialization,
        completedCases: r.completedCases,
      })),
    ]);
  } catch (error) {
    console.log("Error in getApprovedVolunteers controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const approveUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    if (getIsMongoConnected()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      const pendingUser = await PendingUser.findById(id);
      if (!pendingUser) {
        return res.status(404).json({ message: "Pending user not found" });
      }

      const existingUser = await User.findOne({ email: pendingUser.email });
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const newUser = await new User({
        fullName: pendingUser.fullName,
        email: pendingUser.email,
        password: pendingUser.password,
        adharPic: pendingUser.adharPic,
      }).save();

      await PendingUser.findByIdAndDelete(id);

      return res.status(200).json({
        message: "User approved",
        user: {
          _id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          role: newUser.role,
        },
      });
    }

    // In-memory store path
    const idx = memoryStore.pendingUsers.findIndex((u) => u._id === id);
    if (idx === -1) {
      return res.status(404).json({ message: "Pending user not found" });
    }

    const pendingUser = memoryStore.pendingUsers[idx];
    const existing = memoryStore.users.some(
      (u) => u.email === pendingUser.email
    );
    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

    const now = new Date().toISOString();
    const newUser = {
      _id: generateObjectId(),
      fullName: pendingUser.fullName,
      email: pendingUser.email,
      password: pendingUser.password,
      adharPic: pendingUser.adharPic,
      role: "VOLUNTEER" as const,
      createdAt: now,
      updatedAt: now,
    };

    memoryStore.users.unshift(newUser);
    memoryStore.pendingUsers.splice(idx, 1);

    return res.status(200).json({
      message: "User approved",
      user: {
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.log("Error in approveUser controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const rejectUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    if (getIsMongoConnected()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      const pendingUser = await PendingUser.findByIdAndDelete(id);
      if (!pendingUser) {
        return res.status(404).json({ message: "Pending user not found" });
      }

      return res.status(200).json({ message: "User rejected and removed" });
    }

    const idx = memoryStore.pendingUsers.findIndex((u) => u._id === id);
    if (idx === -1) {
      return res.status(404).json({ message: "Pending user not found" });
    }

    memoryStore.pendingUsers.splice(idx, 1);
    return res.status(200).json({ message: "User rejected and removed" });
  } catch (error) {
    console.log("Error in rejectUser controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const resolveReport = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    if (getIsMongoConnected()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid report id" });
      }

      const report = await Report.findById(id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      if (report.status === "RESOLVED") {
        return res.status(400).json({ message: "Report is already resolved" });
      }

      report.status = "RESOLVED";
      report.resolvedAt = new Date();
      await report.save();

      return res.status(200).json({
        _id: report._id,
        status: report.status,
        resolvedAt: report.resolvedAt,
      });
    }

    const report = memoryStore.reports.find((r) => r._id === id);
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    if (report.status === "RESOLVED") {
      return res.status(400).json({ message: "Report is already resolved" });
    }

    const resolvedAt = new Date().toISOString();
    report.status = "RESOLVED";
    report.resolvedAt = resolvedAt;
    report.updatedAt = resolvedAt;

    return res.status(200).json({
      _id: report._id,
      status: report.status,
      resolvedAt: report.resolvedAt,
    });
  } catch (error) {
    console.log("Error in resolveReport controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteReport = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    if (getIsMongoConnected()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid report id" });
      }

      const report = await Report.findByIdAndDelete(id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      return res.status(200).json({ message: "Report deleted" });
    }

    const idx = memoryStore.reports.findIndex((r) => r._id === id);
    if (idx === -1) {
      return res.status(404).json({ message: "Report not found" });
    }

    memoryStore.reports.splice(idx, 1);
    return res.status(200).json({ message: "Report deleted" });
  } catch (error) {
    console.log("Error in deleteReport controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};