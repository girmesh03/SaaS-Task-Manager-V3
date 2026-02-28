/**
 * @file Canonical dashboard route contracts (phase 2 scaffolding).
 */
import { Router } from "express";
import {
  dashboardOverviewValidators,
  dashboardSearchValidators,
} from "../middlewares/validators/index.js";
import { authorize } from "../middlewares/authorization.js";
import { requireAuth } from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validation.js";
import {
  getDashboardOverview,
  searchDashboard,
} from "../controllers/dashboardController.js";

const router = Router();

router.get(
  "/overview",
  requireAuth,
  validate(dashboardOverviewValidators),
  authorize("Organization", "read"),
  getDashboardOverview
);

router.get(
  "/search",
  requireAuth,
  validate(dashboardSearchValidators),
  searchDashboard
);

export default router;
