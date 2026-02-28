/**
 * @file Notification realtime helpers.
 *
 * Controllers should emit notification socket events only after notification records are created.
 */

import { SOCKET_EVENTS } from "../utils/constants.js";
import { normalizeId } from "../utils/helpers.js";
import { emitToUser } from "./socketService.js";

/**
 * Emits a NOTIFICATION_CREATED socket event to a list of recipients.
 *
 * @param {Array<string | import("mongoose").Types.ObjectId>} userIds - Recipient ids.
 * @param {{ entityModel?: string | null; entityId?: string | null }} payload - Event payload.
 * @returns {void} Emits events when socket service is active.
 * @throws {never} This helper does not throw.
 */
export const emitNotificationCreated = (userIds = [], payload = {}) => {
  const normalizedIds = Array.from(
    new Set((Array.isArray(userIds) ? userIds : []).map((id) => normalizeId(id)).filter(Boolean))
  );

  normalizedIds.forEach((userId) => {
    emitToUser({
      userId,
      event: SOCKET_EVENTS.NOTIFICATION_CREATED,
      payload,
    });
  });
};

export default {
  emitNotificationCreated,
};

