import express from "express";
import {
  createReport,
  getReports,
  assignReport,
} from "../controllers/report.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", createReport); // public citizen report submission
router.get("/", getReports); // returns public feed; includes reporterContact when authenticated
router.patch("/:id/assign", protectRoute, assignReport); // volunteer + admin assignment

export default router;