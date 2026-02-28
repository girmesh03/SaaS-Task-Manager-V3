import Department from "../../models/Department.js";
import Material from "../../models/Material.js";
import Task from "../../models/Task.js";
import User from "../../models/User.js";
import Vendor from "../../models/Vendor.js";
import { searchDashboard } from "../../controllers/dashboardController.js";
import {
  MATERIAL_STATUS,
  TASK_PRIORITY,
  TASK_STATUS,
  TASK_TYPE,
  VENDOR_STATUS,
} from "../../utils/constants.js";
import {
  assert,
  cleanupPhase4Fixture,
  createPhase4Fixture,
  runController,
  setupDb,
  teardownDb,
} from "./test-helpers.js";

const main = async () => {
  await setupDb();
  const fixture = await createPhase4Fixture({ withSecondDepartmentUser: true });

  let failure = null;

  try {
    const needle = "Needle";
    const secondDepartment = fixture.secondDepartmentContext?.department;
    const secondUser = fixture.secondDepartmentContext?.user;

    assert(secondDepartment, "Expected second department in fixture");
    assert(secondUser, "Expected second department user in fixture");

    await Department.findByIdAndUpdate(secondDepartment._id, {
      $set: { name: `${needle} Dept` },
    });
    await User.findByIdAndUpdate(secondUser._id, {
      $set: { firstName: needle, lastName: "User" },
    });

    await Task.create({
      type: TASK_TYPE.PROJECT,
      title: `${needle} Task`,
      description: "Search test task description",
      status: TASK_STATUS.TODO,
      priority: TASK_PRIORITY.MEDIUM,
      tags: [],
      watchers: [],
      organization: fixture.organization._id,
      department: secondDepartment._id,
      createdBy: fixture.actor._id,
      vendor: fixture.vendor._id,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
    });

    await Material.create({
      name: `${needle} Material`,
      sku: `SKU-${needle.toUpperCase()}`,
      status: MATERIAL_STATUS.ACTIVE,
      description: "Search test material",
      unit: "pcs",
      category: "Other",
      price: 10,
      inventory: {
        stockOnHand: 10,
        lowStockThreshold: 2,
        reorderQuantity: 5,
        lastRestockedAt: null,
      },
      organization: fixture.organization._id,
      department: secondDepartment._id,
      createdBy: fixture.actor._id,
    });

    await Vendor.create({
      name: `${needle} Vendor`,
      email: `${needle.toLowerCase()}@gmail.com`,
      phone: "+251900000000",
      website: "",
      location: "Addis Ababa",
      address: "Addis Ababa",
      description: "Search test vendor",
      status: VENDOR_STATUS.ACTIVE,
      isVerifiedPartner: false,
      rating: null,
      organization: fixture.organization._id,
      createdBy: fixture.actor._id,
    });

    // Admin should see cross-department matches within org
    const resAdmin = await runController(searchDashboard, {
      user: fixture.actor,
      validated: { params: {}, body: {}, query: { q: needle, limit: 5 } },
    });

    assert(resAdmin.statusCode === 200, "Expected 200 searchDashboard for admin");
    const adminGroups = resAdmin.payload?.data?.groups || [];
    const adminKeys = adminGroups.map((group) => group.key);
    assert(adminKeys.includes("departments"), "Expected departments group for admin");
    assert(adminKeys.includes("users"), "Expected users group for admin");
    assert(adminKeys.includes("tasks"), "Expected tasks group for admin");
    assert(adminKeys.includes("materials"), "Expected materials group for admin");
    assert(adminKeys.includes("vendors"), "Expected vendors group for admin");

    // User should be restricted to department-scoped resources; vendor is org-scoped
    const resUser = await runController(searchDashboard, {
      user: fixture.watcher,
      validated: { params: {}, body: {}, query: { q: needle, limit: 5 } },
    });

    assert(resUser.statusCode === 200, "Expected 200 searchDashboard for user");
    const userGroups = resUser.payload?.data?.groups || [];
    const userKeys = userGroups.map((group) => group.key);
    assert(
      userKeys.length === 1 && userKeys[0] === "vendors",
      `Expected only vendors group for dept-scoped user, got: ${userKeys.join(",")}`
    );
  } catch (error) {
    failure = error;
  } finally {
    await cleanupPhase4Fixture(fixture);
    await teardownDb();
  }

  if (failure) {
    throw failure;
  }

  // eslint-disable-next-line no-console
  console.log("dashboard-search-controller.test.js passed");
};

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("dashboard-search-controller.test.js failed", error);
  process.exit(1);
});
