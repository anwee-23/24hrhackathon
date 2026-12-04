import express from "express";
import {
  getPendingUsers,
  approveUser,
  rejectUser,
  resolveReport,
  deleteReport,
} from "../controllers/admin.controller.js";
import { protectRoute, adminOnly } from "../middleware/auth.middleware.js";

const router = express.Router();

// every route in this file is admin only
router.use(protectRoute, adminOnly);

router.get("/users/pending", getPendingUsers);
router.post("/users/:id/approve", approveUser);
router.delete("/users/:id/reject", rejectUser);
router.patch("/reports/:id/resolve", resolveReport);
router.delete("/reports/:id", deleteReport);

export default router;