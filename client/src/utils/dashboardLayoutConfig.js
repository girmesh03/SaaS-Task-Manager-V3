/**
 * @file Dashboard layout navigation config and route-title helpers.
 *
 * Centralizes dashboard navigation constants so the layout shell can stay
 * compositional and avoids in-file hardcoded link arrays.
 *
 * @throws {never} Module initialization does not throw.
 */

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import TaskAltOutlinedIcon from "@mui/icons-material/TaskAltOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import ApartmentOutlinedIcon from "@mui/icons-material/ApartmentOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";

/**
 * @typedef {"dashboard" | "tasks" | "users" | "profile"} DashboardBottomNavValue
 */

/**
 * @typedef {Object} DashboardNavItem
 * @property {string} label - Visible link label.
 * @property {string} to - Route destination.
 * @property {import("react").ElementType} Icon - MUI icon component.
 * @property {boolean} [showBadge=false] - Whether the drawer should render a badge.
 * @property {boolean} [requiresSuperAdmin=false] - Whether item is SuperAdmin-only.
 */

/**
 * @typedef {Object} DashboardNavSection
 * @property {string} title - Section heading.
 * @property {DashboardNavItem[]} items - Section items.
 */

/**
 * Sidebar navigation sections for the dashboard drawer.
 *
 * Note: Organization switching is intentionally excluded (Phase 4 hardening).
 *
 * @type {DashboardNavSection[]}
 */
export const DASHBOARD_NAV_SECTIONS = Object.freeze([
  {
    title: "Workspace",
    items: [
      {
        label: "Dashboard",
        to: "/dashboard",
        Icon: DashboardOutlinedIcon,
      },
      {
        label: "Tasks",
        to: "/dashboard/tasks",
        Icon: TaskAltOutlinedIcon,
        showBadge: true,
      },
      {
        label: "Users",
        to: "/dashboard/users",
        Icon: PeopleAltOutlinedIcon,
      },
    ],
  },
  {
    title: "Manage",
    items: [
      {
        label: "Departments",
        to: "/dashboard/departments",
        Icon: ApartmentOutlinedIcon,
      },
      {
        label: "Materials",
        to: "/dashboard/materials",
        Icon: Inventory2OutlinedIcon,
      },
      {
        label: "Vendors",
        to: "/dashboard/vendors",
        Icon: LocalShippingOutlinedIcon,
      },
    ],
  },
  {
    title: "Configuration",
    items: [
      {
        label: "Settings",
        to: "/dashboard/settings",
        Icon: SettingsOutlinedIcon,
        requiresSuperAdmin: true,
      },
    ],
  },
]);

/**
 * Bottom navigation actions for mobile (<768px).
 *
 * @type {Array<{ value: DashboardBottomNavValue; label: string; Icon: import("react").ElementType }>}
 */
export const DASHBOARD_BOTTOM_NAV_ACTIONS = Object.freeze([
  { value: "dashboard", label: "Dashboard", Icon: DashboardOutlinedIcon },
  { value: "tasks", label: "Tasks", Icon: TaskAltOutlinedIcon },
  { value: "users", label: "Users", Icon: PeopleAltOutlinedIcon },
  { value: "profile", label: "Profile", Icon: AccountCircleOutlinedIcon },
]);

const PAGE_TITLE_MATCHERS = Object.freeze([
  { match: /^\/dashboard$/, title: "Dashboard" },
  { match: /^\/dashboard\/tasks/, title: "Tasks" },
  // Treat user settings as a profile-focused route rather than the user list.
  { match: /^\/dashboard\/users\/[^/]+\/settings/, title: "Settings" },
  { match: /^\/dashboard\/users/, title: "Users" },
  { match: /^\/dashboard\/departments/, title: "Departments" },
  { match: /^\/dashboard\/materials/, title: "Materials" },
  { match: /^\/dashboard\/vendors/, title: "Vendors" },
  { match: /^\/dashboard\/settings/, title: "Settings" },
]);

/**
 * Resolves the dashboard app bar title from the current route path.
 *
 * @param {string} pathname - Current browser pathname.
 * @returns {string} Matching page title.
 * @throws {never} This resolver does not throw.
 */
export const getDashboardPageTitle = (pathname) => {
  const match = PAGE_TITLE_MATCHERS.find((entry) => entry.match.test(pathname));
  return match ? match.title : "Dashboard";
};

/**
 * Resolves active bottom-navigation value from current route.
 *
 * @param {string} pathname - Current browser pathname.
 * @returns {DashboardBottomNavValue} Active bottom-nav key.
 * @throws {never} This resolver does not throw.
 */
export const getDashboardBottomNavValue = (pathname) => {
  if (pathname.startsWith("/dashboard/tasks")) {
    return "tasks";
  }

  if (pathname.startsWith("/dashboard/users/") && pathname.includes("/settings")) {
    return "profile";
  }

  if (pathname.startsWith("/dashboard/users")) {
    return "users";
  }

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard?")) {
    return "dashboard";
  }

  // Default to dashboard for sections without dedicated bottom-nav entries.
  return "dashboard";
};

