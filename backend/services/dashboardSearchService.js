/**
 * @file Dashboard search service.
 *
 * Provides aggregated, tenant-scoped search results for dashboard global search UX.
 */

import {
  Department,
  Material,
  Task,
  User,
  Vendor,
} from "../models/index.js";
import {
  DASHBOARD_SEARCH_LIMITS,
  USER_ROLES,
} from "../utils/constants.js";
import { normalizeId } from "../utils/helpers.js";
import { buildSearchRegex } from "../utils/searchHelpers.js";

const clampGroupLimit = (value) => {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (Number.isNaN(parsed)) {
    return DASHBOARD_SEARCH_LIMITS.GROUP_DEFAULT_LIMIT;
  }

  return Math.min(
    Math.max(parsed, 1),
    DASHBOARD_SEARCH_LIMITS.GROUP_MAX_LIMIT
  );
};

const isDeptScopedRole = (role) => {
  return [USER_ROLES.MANAGER, USER_ROLES.USER].includes(String(role || ""));
};

const toSearchItem = ({
  entityModel,
  entityId,
  primary,
  secondary,
  isDeleted = false,
  routeHint = null,
}) => {
  const id = normalizeId(entityId);

  return {
    id: id ? `${String(entityModel || "Entity")}:${id}` : null,
    primary: primary || "",
    secondary: secondary || "",
    entityModel: entityModel || "",
    entityId: id,
    isDeleted: Boolean(isDeleted),
    routeHint,
  };
};

/**
 * Performs tenant-scoped dashboard search across supported resources.
 *
 * @async
 * @function searchDashboardResources
 * @param {{
 *   q: string;
 *   limit?: number | string | null;
 *   actor: { role: string; organization: unknown; department: unknown };
 * }} options - Search options.
 * @returns {Promise<{ groups: Array<{ key: string; label: string; items: unknown[] }> }>} Grouped results.
 * @throws {never} Returns empty groups when query is empty or actor scope is incomplete.
 */
export const searchDashboardResources = async ({ q, limit = null, actor }) => {
  const query = String(q || "").trim();
  const organizationId = normalizeId(actor?.organization);
  const departmentId = normalizeId(actor?.department);

  if (!query || !organizationId) {
    return { groups: [] };
  }

  const deptScoped = isDeptScopedRole(actor?.role);
  const perGroupLimit = clampGroupLimit(limit);
  const regex = buildSearchRegex(query);

  const departmentFilter = {
    organization: organizationId,
    $or: [{ name: regex }, { description: regex }],
  };
  if (deptScoped && departmentId) {
    departmentFilter._id = departmentId;
  }

  const userFilter = {
    organization: organizationId,
    $or: [
      { firstName: regex },
      { lastName: regex },
      { email: regex },
      { employeeId: regex },
      { position: regex },
    ],
  };
  if (deptScoped && departmentId) {
    userFilter.department = departmentId;
  }

  const taskFilter = {
    organization: organizationId,
    $or: [{ title: regex }, { description: regex }, { tags: regex }],
  };
  if (deptScoped && departmentId) {
    taskFilter.department = departmentId;
  }

  const materialFilter = {
    organization: organizationId,
    $or: [{ name: regex }, { sku: regex }, { description: regex }],
  };
  if (deptScoped && departmentId) {
    materialFilter.department = departmentId;
  }

  const vendorFilter = {
    organization: organizationId,
    $or: [{ name: regex }, { email: regex }, { phone: regex }],
  };

  const [
    departments,
    users,
    tasks,
    materials,
    vendors,
  ] = await Promise.all([
    Department.find(departmentFilter)
      .select("name status isDeleted")
      .sort({ updatedAt: -1 })
      .limit(perGroupLimit),
    User.find(userFilter)
      .select("firstName lastName email role department isDeleted")
      .sort({ updatedAt: -1 })
      .limit(perGroupLimit),
    Task.find(taskFilter)
      .select("title type status priority department isDeleted")
      .sort({ updatedAt: -1 })
      .limit(perGroupLimit),
    Material.find(materialFilter)
      .select("name sku status unit department isDeleted")
      .sort({ updatedAt: -1 })
      .limit(perGroupLimit),
    Vendor.find(vendorFilter)
      .select("name email phone status isDeleted")
      .sort({ updatedAt: -1 })
      .limit(perGroupLimit),
  ]);

  /** @type {Array<{ key: string; label: string; items: unknown[] }>} */
  const groups = [];

  if (departments.length) {
    groups.push({
      key: "departments",
      label: "Departments",
      items: departments.map((department) =>
        toSearchItem({
          entityModel: "Department",
          entityId: department._id,
          primary: department.name,
          secondary: department.status ? `Status: ${department.status}` : "",
          isDeleted: department.isDeleted,
          routeHint: `/dashboard/departments/${normalizeId(department._id)}`,
        })
      ),
    });
  }

  if (users.length) {
    groups.push({
      key: "users",
      label: "Users",
      items: users.map((user) =>
        toSearchItem({
          entityModel: "User",
          entityId: user._id,
          primary: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
          secondary: user.email ? `${user.email} • ${user.role || ""}`.trim() : user.role || "",
          isDeleted: user.isDeleted,
          routeHint: `/dashboard/users/${normalizeId(user._id)}`,
        })
      ),
    });
  }

  if (tasks.length) {
    groups.push({
      key: "tasks",
      label: "Tasks",
      items: tasks.map((task) =>
        toSearchItem({
          entityModel: "Task",
          entityId: task._id,
          primary: task.title,
          secondary: `${task.type || ""}${task.status ? ` • ${task.status}` : ""}`.trim(),
          isDeleted: task.isDeleted,
          routeHint: `/dashboard/tasks/${normalizeId(task._id)}`,
        })
      ),
    });
  }

  if (materials.length) {
    groups.push({
      key: "materials",
      label: "Materials",
      items: materials.map((material) =>
        toSearchItem({
          entityModel: "Material",
          entityId: material._id,
          primary: material.name,
          secondary: material.sku ? `SKU: ${material.sku}` : material.status || "",
          isDeleted: material.isDeleted,
          routeHint: `/dashboard/materials/${normalizeId(material._id)}`,
        })
      ),
    });
  }

  if (vendors.length) {
    groups.push({
      key: "vendors",
      label: "Vendors",
      items: vendors.map((vendor) =>
        toSearchItem({
          entityModel: "Vendor",
          entityId: vendor._id,
          primary: vendor.name,
          secondary: vendor.email || vendor.phone || vendor.status || "",
          isDeleted: vendor.isDeleted,
          routeHint: `/dashboard/vendors/${normalizeId(vendor._id)}`,
        })
      ),
    });
  }

  return { groups };
};

export default {
  searchDashboardResources,
};
