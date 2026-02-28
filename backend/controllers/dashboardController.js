/**
 * @file Dashboard controllers.
 */
import { createPlaceholderController } from "./controllerPlaceholders.js";
import asyncHandler from "express-async-handler";
import { HTTP_STATUS } from "../utils/constants.js";
import { searchDashboardResources } from "../services/dashboardSearchService.js";

export const getDashboardOverview = createPlaceholderController("Dashboard", "getDashboardOverview");
export const getDepartmentDashboard = createPlaceholderController("Dashboard", "getDepartmentDashboard");
export const getDepartmentActivity = createPlaceholderController("Dashboard", "getDepartmentActivity");

/**
 * GET /api/dashboard/search
 *
 * @async
 * @function searchDashboard
 * @param {import("express").Request & {
 *   user: { role: string; organization: unknown; department: unknown };
 *   validated: { query: { q: string; limit?: number | string } };
 * }} req - Express request with validated query.
 * @param {import("express").Response} res - Express response.
 * @param {import("express").NextFunction} next - Express next handler.
 * @returns {Promise<void>} Sends grouped search results.
 * @throws {Error} Forwards unexpected errors to Express error handler.
 *
 * @description
 * Business Rules:
 * - Always scopes results to the authenticated user's organization.
 * - For Manager/User roles, department-scoped resources are restricted to the user's department.
 * - Organizations are explicitly excluded from search results.
 * - Backend enforces per-group limits; the UI can safely render results grouped in an accordion.
 */
export const searchDashboard = asyncHandler(async (req, res, next) => {
  try {
    const query = req.validated.query || {};
    const result = await searchDashboardResources({
      q: query.q,
      limit: query.limit,
      actor: req.user,
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        groups: result.groups || [],
      },
    });
  } catch (error) {
    next(error);
  }
});

export default {
  getDashboardOverview,
  getDepartmentDashboard,
  getDepartmentActivity,
  searchDashboard,
};
