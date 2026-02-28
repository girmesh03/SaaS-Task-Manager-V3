/**
 * @file Platform-only seed script (wipe + platform org/department/superadmin).
 *
 * This script is intentionally standalone:
 * - It does not import from or modify the existing Phase 3/4 seed tooling in this folder.
 * - It wipes the database and seeds ONLY the platform org graph.
 *
 * Usage:
 * - `npm run seed-platform` (from `backend/`)
 *
 * Safety:
 * - Development-only guard (refuses to run outside `NODE_ENV=development`).
 * - All destructive + write operations are executed inside a single MongoDB
 *   transaction via a session to ensure all-or-nothing seeding.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../config/db.js";
import Department from "../models/Department.js";
import Organization from "../models/Organization.js";
import User from "../models/User.js";
import { USER_ROLES } from "../utils/constants.js";
import { isDevelopmentEnv, withMongoTransaction } from "../utils/helpers.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "..", ".env"),
});

/**
 * Reads a required environment variable.
 *
 * @param {NodeJS.ProcessEnv} env - Environment map.
 * @param {string} key - Variable key.
 * @returns {string} Normalized non-empty value.
 * @throws {Error} When the key is missing or blank.
 */
const requireEnv = (env, key) => {
  const value = String(env[key] || "").trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

/**
 * Returns current database collection names (excluding system collections).
 *
 * @returns {Promise<string[]>} Collection names.
 * @throws {Error} When MongoDB connection is not initialized.
 */
const listCollectionNames = async () => {
  const db = mongoose.connection?.db;
  if (!db) {
    throw new Error("Database connection is not initialized");
  }

  const collections = await db
    .listCollections({}, { nameOnly: true })
    .toArray();

  return collections
    .map((entry) => entry?.name)
    .filter(Boolean)
    .filter((name) => !String(name).startsWith("system."));
};

/**
 * Deletes all documents from the provided collections using the given session.
 *
 * @param {string[]} collectionNames - Collection names to wipe.
 * @param {import("mongoose").ClientSession} session - Active MongoDB session.
 * @returns {Promise<void>} Resolves when wipe completes.
 * @throws {Error} When MongoDB connection is not initialized or wipe fails.
 */
const wipeCollections = async (collectionNames, session) => {
  const db = mongoose.connection?.db;
  if (!db) {
    throw new Error("Database connection is not initialized");
  }

  for (const name of collectionNames) {
    await db.collection(name).deleteMany({}, { session });
  }
};

/**
 * Resolves platform seed inputs from environment.
 *
 * @param {NodeJS.ProcessEnv} env - Environment map.
 * @returns {{
 *   organization: {
 *     name: string;
 *     description: string;
 *     email: string;
 *     phone: string;
 *     address: string;
 *     size: string;
 *     industry: string;
 *   };
 *   department: {
 *     name: string;
 *     description: string;
 *   };
 *   user: {
 *     firstName: string;
 *     lastName: string;
 *     position: string;
 *     email: string;
 *     password: string;
 *   };
 * }} Platform seed payload.
 * @throws {Error} When required seed inputs are missing.
 */
const getPlatformSeedInputs = (env) => {
  // Validate DB config is present early (connectDB will use the same env).
  const mongoUri = String(env.MONGO_URI || env.MONGODB_URI || "").trim();
  if (!mongoUri) {
    throw new Error("Missing MongoDB connection string (MONGO_URI or MONGODB_URI)");
  }

  return {
    organization: {
      name: requireEnv(env, "PLATFORM_ORGANIZATION_NAME"),
      description: requireEnv(env, "PLATFORM_ORGANIZATION_DESCRIPTION"),
      email: requireEnv(env, "PLATFORM_ORGANIZATION_EMAIL"),
      phone: requireEnv(env, "PLATFORM_ORGANIZATION_PHONE"),
      address: requireEnv(env, "PLATFORM_ORGANIZATION_ADDRESS"),
      size: requireEnv(env, "PLATFORM_ORGANIZATION_SIZE"),
      industry: requireEnv(env, "PLATFORM_ORGANIZATION_INDUSTRY"),
    },
    department: {
      name: requireEnv(env, "PLATFORM_DEPARTMENT_NAME"),
      description: requireEnv(env, "PLATFORM_DEPARTMENT_DESCRIPTION"),
    },
    user: {
      firstName: requireEnv(env, "PLATFORM_ADMIN_FIRST_NAME"),
      lastName: requireEnv(env, "PLATFORM_ADMIN_LAST_NAME"),
      position: requireEnv(env, "PLATFORM_ADMIN_POSITION"),
      email: requireEnv(env, "PLATFORM_ADMIN_EMAIL"),
      password: requireEnv(env, "PLATFORM_ADMIN_PASSWORD"),
    },
  };
};

/**
 * Executes platform-only seed flow.
 *
 * @returns {Promise<void>} Resolves when seed completes.
 * @throws {Error} When runtime is not development or seed fails.
 */
const runSeedPlatform = async () => {
  if (!isDevelopmentEnv(process.env)) {
    throw new Error("seed-platform is allowed only in development mode");
  }

  // Read and validate seed inputs before touching the database.
  const seedInputs = getPlatformSeedInputs(process.env);

  await connectDB();

  try {
    const collectionNames = await listCollectionNames();
    const seedUserId = new mongoose.Types.ObjectId();

    const result = await withMongoTransaction(async (session) => {
      await wipeCollections(collectionNames, session);

      const [organization] = await Organization.create(
        [
          {
            ...seedInputs.organization,
            isPlatformOrg: true,
            isVerified: true,
            verifiedAt: new Date(),
            createdBy: seedUserId,
          },
        ],
        { session }
      );

      const [department] = await Department.create(
        [
          {
            ...seedInputs.department,
            organization: organization._id,
            manager: seedUserId,
            createdBy: seedUserId,
          },
        ],
        { session }
      );

      const [user] = await User.create(
        [
          {
            _id: seedUserId,
            ...seedInputs.user,
            role: USER_ROLES.SUPER_ADMIN,
            organization: organization._id,
            department: department._id,
            isHod: true,
            isPlatformOrgUser: true,
            isVerified: true,
            emailVerifiedAt: new Date(),
            createdBy: seedUserId,
          },
        ],
        { session }
      );

      return {
        wipedCollections: collectionNames.length,
        organizationId: String(organization._id),
        departmentId: String(department._id),
        userId: String(user._id),
        userEmail: user.email,
      };
    });

    // Keep output minimal and avoid printing any sensitive values.
    // eslint-disable-next-line no-console
    console.log("seed-platform completed", result);
  } finally {
    await disconnectDB();
  }
};

runSeedPlatform()
  .then(() => process.exit(0))
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error("seed-platform failed", {
      message: error?.message,
      stack: error?.stack,
    });
    process.exit(1);
  });

