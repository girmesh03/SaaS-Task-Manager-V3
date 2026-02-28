/**
 * @file Notification dispatch helpers (preference-aware).
 *
 * Centralizes in-app notification creation so controllers can:
 * - Deduplicate recipients
 * - Respect user preferences (inAppEnabled + inAppEvents[eventKey])
 * - Create notification records transactionally when a session is supplied
 */

import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { PREFERENCE_NOTIFICATION_EVENT_KEYS, USER_STATUS } from "../utils/constants.js";
import {
  filterRecipientsByNotificationPreferences,
  normalizeId,
} from "../utils/helpers.js";
import logger from "../utils/logger.js";

/**
 * Dispatches preference-respecting in-app notifications to recipients.
 *
 * @async
 * @function dispatchInAppNotifications
 * @param {{
 *   recipients: Array<string | import("mongoose").Types.ObjectId>;
 *   eventKey: (typeof PREFERENCE_NOTIFICATION_EVENT_KEYS)[number];
 *   title: string;
 *   message: string;
 *   organizationId: string;
 *   departmentId: string;
 *   entityModel?: string | null;
 *   entityId?: string | import("mongoose").Types.ObjectId | null;
 *   session?: import("mongoose").ClientSession | null;
 * }} options - Dispatch options.
 * @returns {Promise<string[]>} Recipient ids that received notification records.
 * @throws {never} Failures are logged and converted to an empty recipient list.
 */
export const dispatchInAppNotifications = async ({
  recipients,
  eventKey,
  title,
  message,
  organizationId,
  departmentId,
  entityModel = null,
  entityId = null,
  session = null,
}) => {
  const resolvedEventKey = String(eventKey || "");
  if (!PREFERENCE_NOTIFICATION_EVENT_KEYS.includes(resolvedEventKey)) {
    logger.warn("Ignoring notification dispatch for unsupported eventKey", { eventKey });
    return [];
  }

  const uniqueRecipientIds = Array.from(
    new Set(
      (Array.isArray(recipients) ? recipients : [])
        .map((id) => normalizeId(id))
        .filter(Boolean)
    )
  );

  if (uniqueRecipientIds.length === 0) {
    return [];
  }

  try {
    const userQuery = User.find({
      _id: { $in: uniqueRecipientIds },
      organization: organizationId,
      department: departmentId,
      status: USER_STATUS.ACTIVE,
      isVerified: true,
      isDeleted: false,
    }).select("_id preferences.notifications");

    if (session) {
      userQuery.session(session);
    }

    const users = await userQuery.exec();
    const usersById = new Map(
      users.map((user) => [normalizeId(user._id), user])
    );

    const eligibleRecipientIds = filterRecipientsByNotificationPreferences({
      recipients: uniqueRecipientIds,
      usersById,
      eventKey: resolvedEventKey,
      channel: "inApp",
    });

    if (eligibleRecipientIds.length === 0) {
      return [];
    }

    const payloads = eligibleRecipientIds.map((userId) => ({
      title,
      message,
      user: userId,
      organization: organizationId,
      department: departmentId,
      entityModel: entityModel || null,
      entity: entityId || null,
    }));

    await Notification.create(payloads, session ? { session } : undefined);
    return eligibleRecipientIds;
  } catch (error) {
    logger.error("Notification dispatch failed", {
      message: error?.message,
      eventKey: resolvedEventKey,
      organizationId,
      departmentId,
    });
    return [];
  }
};

export default {
  dispatchInAppNotifications,
};

