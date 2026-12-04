import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import PendingUser from "../models/PendingUser.js";
import cloudinary from "../lib/cloudinary.js";
import { generateToken } from "../lib/util.js";
import { getIsMongoConnected } from "../lib/db.js";
import { generateObjectId, memoryStore } from "../lib/store.js";

const hasCloudinaryConfig = (): boolean => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

export const signup = async (req: Request, res: Response) => {
  const { fullName, password, adharPic } = req.body;
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  try {
    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      !email ||
      typeof password !== "string" ||
      !password ||
      typeof adharPic !== "string" ||
      !adharPic.trim()
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    let uploadedUrl = adharPic;
    if (hasCloudinaryConfig() && adharPic.startsWith("data:image/")) {
      try {
        const uploadResponse = await cloudinary.uploader.upload(adharPic, {
          type: "authenticated",
        });
        uploadedUrl = uploadResponse.secure_url;
      } catch {
        uploadedUrl = adharPic;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (getIsMongoConnected()) {
      const [pendingUser, existingUser] = await Promise.all([
        PendingUser.findOne({ email }),
        User.findOne({ email }),
      ]);
      if (pendingUser || existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }

      const savedPendingUser = await new PendingUser({
        fullName: fullName.trim(),
        email,
        password: hashedPassword,
        adharPic: uploadedUrl,
      }).save();

      return res.status(201).json({
        _id: savedPendingUser._id,
        fullName: savedPendingUser.fullName,
        email: savedPendingUser.email,
        message: "Signup submitted, awaiting admin approval",
      });
    }

    // In-memory store path
    const existsInPending = memoryStore.pendingUsers.some(
      (u) => u.email === email
    );
    const existsInUsers = memoryStore.users.some((u) => u.email === email);
    if (existsInPending || existsInUsers) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const now = new Date().toISOString();
    const newPending = {
      _id: generateObjectId(),
      fullName: fullName.trim(),
      email,
      password: hashedPassword,
      adharPic: uploadedUrl,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.pendingUsers.unshift(newPending);

    return res.status(201).json({
      _id: newPending._id,
      fullName: newPending.fullName,
      email: newPending.email,
      message: "Signup submitted, awaiting admin approval",
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      return res.status(400).json({ message: "Email already exists" });
    }
    console.log("Error in signup controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const login = async (req: Request, res: Response) => {
  const { password } = req.body;
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  try {
    if (!email || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && password === envPasscode) {
      const hashedPassword = await bcrypt.hash(password, 10);
      if (getIsMongoConnected()) {
        let adminUser = await User.findOne({ email });
        if (!adminUser) {
          adminUser = await new User({
            fullName: "Municipal Admin",
            email,
            password: hashedPassword,
            role: "ADMIN",
          }).save();
        } else if (adminUser.role !== "ADMIN") {
          adminUser.role = "ADMIN";
          await adminUser.save();
        }
        const token = generateToken(adminUser._id.toString(), res);
        return res.status(200).json({
          _id: adminUser._id,
          fullName: adminUser.fullName,
          email: adminUser.email,
          role: adminUser.role,
          token,
        });
      }

      let memAdmin = memoryStore.users.find((u) => u.email === email);
      if (!memAdmin) {
        const now = new Date().toISOString();
        memAdmin = {
          _id: generateObjectId(),
          fullName: "Municipal Admin",
          email,
          password: hashedPassword,
          adharPic: "",
          role: "ADMIN",
          createdAt: now,
          updatedAt: now,
        };
        memoryStore.users.push(memAdmin);
      } else {
        memAdmin.role = "ADMIN";
      }
      const token = generateToken(memAdmin._id, res);
      return res.status(200).json({
        _id: memAdmin._id,
        fullName: memAdmin.fullName,
        email: memAdmin.email,
        role: memAdmin.role,
        token,
      });
    }

    if (getIsMongoConnected()) {
      const user = await User.findOne({ email });
      if (!user) {
        const pendingUser = await PendingUser.findOne({ email });
        if (pendingUser) {
          const isPendingPasswordCorrect = await bcrypt.compare(
            password,
            pendingUser.password
          );
          if (isPendingPasswordCorrect) {
            return res
              .status(403)
              .json({ message: "Your account is awaiting admin approval" });
          }
        }
        return res.status(400).json({ message: "Invalid credentials" });
      }

      const isPasswordCorrect = await bcrypt.compare(password, user.password);
      if (!isPasswordCorrect) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      const token = generateToken(user._id.toString(), res);
      return res.status(200).json({
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        token,
      });
    }

    // In-memory store path
    const user = memoryStore.users.find((u) => u.email === email);
    if (!user) {
      const pendingUser = memoryStore.pendingUsers.find(
        (u) => u.email === email
      );
      if (pendingUser) {
        const isPendingPasswordCorrect = await bcrypt.compare(
          password,
          pendingUser.password
        );
        if (isPendingPasswordCorrect) {
          return res
            .status(403)
            .json({ message: "Your account is awaiting admin approval" });
        }
      }
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user._id, res);
    return res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      token,
    });
  } catch (error) {
    console.log("Error in login controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getBootstrapStatus = async (_req: Request, res: Response) => {
  try {
    const hasEnvPasscode = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );

    let hasAdminUser = false;
    if (getIsMongoConnected()) {
      const adminDoc = await User.findOne({ role: "ADMIN" }).select("_id");
      hasAdminUser = Boolean(adminDoc);
    } else {
      hasAdminUser = memoryStore.users.some((u) => u.role === "ADMIN");
    }

    res.status(200).json({
      adminClaimed: hasEnvPasscode || hasAdminUser,
      requiresEnvPasscode: hasEnvPasscode,
    });
  } catch (error) {
    console.log("Error in getBootstrapStatus:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const claimAdmin = async (req: Request, res: Response) => {
  const { fullName, password } = req.body;
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      !email ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: "Full name, valid email, and password (min 6 chars) are required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (envPasscode) {
      if (password !== envPasscode) {
        return res
          .status(403)
          .json({ message: "Invalid configured ADMIN_PASSCODE" });
      }
    } else {
      // One-time bootstrap check: lock once an admin account has been claimed
      const alreadyClaimed = getIsMongoConnected()
        ? Boolean(await User.findOne({ role: "ADMIN" }))
        : memoryStore.users.some((u) => u.role === "ADMIN");

      if (alreadyClaimed) {
        return res.status(403).json({
          message:
            "Initial admin account has already been claimed. Please sign in with your claimed credentials.",
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (getIsMongoConnected()) {
      let adminUser = await User.findOne({ email });
      if (!adminUser) {
        adminUser = await new User({
          fullName: fullName.trim(),
          email,
          password: hashedPassword,
          role: "ADMIN",
        }).save();
      }
      const token = generateToken(adminUser._id.toString(), res);
      return res.status(201).json({
        _id: adminUser._id,
        fullName: adminUser.fullName,
        email: adminUser.email,
        role: adminUser.role,
        token,
      });
    }

    const now = new Date().toISOString();
    const newAdmin = {
      _id: generateObjectId(),
      fullName: fullName.trim(),
      email,
      password: hashedPassword,
      adharPic: "",
      role: "ADMIN" as const,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.users.push(newAdmin);

    const token = generateToken(newAdmin._id, res);
    return res.status(201).json({
      _id: newAdmin._id,
      fullName: newAdmin.fullName,
      email: newAdmin.email,
      role: newAdmin.role,
      token,
    });
  } catch (error) {
    console.log("Error in claimAdmin controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const logout = (_req: Request, res: Response) => {
  res.cookie("jwt", "", {
    maxAge: 0,
    httpOnly: true,
    sameSite: "none",
    secure: true,
    partitioned: true,
  });
  res.status(200).json({ message: "Logged out successfully" });
};

export const checkAuth = (req: Request, res: Response) => {
  res.status(200).json(req.user);
};