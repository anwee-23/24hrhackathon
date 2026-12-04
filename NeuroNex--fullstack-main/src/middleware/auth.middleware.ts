import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import User, { IUser } from "../models/User.js";
import { getIsMongoConnected } from "../lib/db.js";
import { getJwtSecret } from "../lib/util.js";
import { memoryStore } from "../lib/store.js";

export interface AuthenticatedUser {
  _id: string;
  fullName: string;
  email: string;
  role: "VOLUNTEER" | "ADMIN";
  adharPic?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: IUser | AuthenticatedUser;
    }
  }
}

export const extractTokenFromRequest = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) return bearerToken;
  }
  if (req.cookies && typeof req.cookies.jwt === "string" && req.cookies.jwt) {
    return req.cookies.jwt;
  }
  return null;
};

export const resolveUserFromToken = async (
  token: string
): Promise<AuthenticatedUser | null> => {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (!decoded || typeof decoded.userId !== "string") return null;

    if (getIsMongoConnected()) {
      const user = await User.findById(decoded.userId).select("-password");
      if (user) {
        return {
          _id: user._id.toString(),
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          adharPic: user.adharPic,
        };
      }
    }

    const memUser = memoryStore.users.find((u) => u._id === decoded.userId);
    if (!memUser) return null;
    return {
      _id: memUser._id,
      fullName: memUser.fullName,
      email: memUser.email,
      role: memUser.role,
      adharPic: memUser.adharPic,
    };
  } catch {
    return null;
  }
};

export const protectRoute = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // If authenticating via cookie on state-changing requests, verify X-Requested-With or same-origin header
    const hasBearer =
      typeof req.headers.authorization === "string" &&
      req.headers.authorization.startsWith("Bearer ");
    const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
    if (!hasBearer && isMutating) {
      const xrw = req.headers["x-requested-with"];
      if (!xrw) {
        return res
          .status(403)
          .json({ message: "Missing X-Requested-With security header" });
      }
    }

    const token = extractTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ message: "Not logged in" });
    }

    const user = await resolveUserFromToken(token);
    if (!user) {
      return res.status(401).json({ message: "User not found or session expired" });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const adminOnly = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access only" });
  }
  next();
};