/**
 * @file Dashboard endpoint validators.
 */
import { param, query } from "express-validator";
import Department from "../../models/Department.js";
import { DASHBOARD_SEARCH_LIMITS } from "../../utils/constants.js";
import { isoDateQuery, objectIdParam, paginationValidators } from "./shared.js";

const ensureDepartmentExists = async (value) => {
  const department = await Department.findById(value).withDeleted();
  if (!department) {
    throw new Error("Department not found");
  }

  return true;
};

/**
 * Validators for `GET /api/dashboard/overview`.
 *
 * @type {import("express-validator").ValidationChain[]}
 */
export const dashboardOverviewValidators = [
  isoDateQuery("from"),
  isoDateQuery("to"),
  query("departmentId")
    .optional()
    .isMongoId()
    .withMessage("departmentId must be a valid object id"),
];

/**
 * Validators for `GET /api/dashboard/search`.
 *
 * @type {import("express-validator").ValidationChain[]}
 */
export const dashboardSearchValidators = [
  query("q")
    .exists({ checkFalsy: true })
    .withMessage("q is required")
    .bail()
    .isString()
    .withMessage("q must be a string")
    .bail()
    .trim()
    .isLength({
      min: DASHBOARD_SEARCH_LIMITS.QUERY_MIN_CHARS,
      max: DASHBOARD_SEARCH_LIMITS.QUERY_MAX_CHARS,
    })
    .withMessage("q is invalid"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: DASHBOARD_SEARCH_LIMITS.GROUP_MAX_LIMIT })
    .withMessage("limit is invalid"),
];

/**
 * Validators for common `:departmentId` params in dashboard routes.
 *
 * @type {import("express-validator").ValidationChain[]}
 */
export const departmentDashboardPathValidators = [
  objectIdParam("departmentId"),
  param("departmentId").custom(ensureDepartmentExists),
];

/**
 * Validators for `GET /api/departments/:departmentId/dashboard`.
 *
 * @type {import("express-validator").ValidationChain[]}
 */
export const departmentOverviewValidators = [...departmentDashboardPathValidators];

/**
 * Validators for `GET /api/departments/:departmentId/activity`.
 *
 * @type {import("express-validator").ValidationChain[]}
 */
export const departmentActivityFeedValidators = [
  ...departmentDashboardPathValidators,
  ...paginationValidators(),
  query("entityModel").optional().isString().trim(),
  isoDateQuery("from"),
  isoDateQuery("to"),
];
