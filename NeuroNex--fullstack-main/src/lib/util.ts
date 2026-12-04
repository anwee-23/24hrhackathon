import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { Response } from "express";

// Use environment JWT_SECRET if set, otherwise generate a strong per-process random secret
const FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString("hex");

export const getJwtSecret = (): string => {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET
    : FALLBACK_JWT_SECRET;
};

export const generateToken = (userId: string, res: Response) => {
  const secret = getJwtSecret();
  const token = jwt.sign({ userId }, secret, { expiresIn: "7d" });

  // Support cross-origin iframe preview cookies as well as standard cookies
  res.cookie("jwt", token, {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: "none",
    secure: true,
    partitioned: true,
  });

  return token;
};