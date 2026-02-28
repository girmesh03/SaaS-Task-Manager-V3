/**
 * @file Notification controllers (Phase 4).
 */

import asyncHandler from "express-async-handler";
import Notification from "../models/Notification.js";
import { HTTP_STATUS } from "../utils/constants.js";
import { NotFoundError } from "../utils/errors.js";
import { normalizeId, parsePagination } from "../utils/helpers.js";
import { buildPaginationMeta } from "../utils/taskHelpers.js";
import { resolveTaskIdForParent } from "../utils/taskParentResolver.js";
import { deleteNotification as deleteNotificationService } from "../services/notificationService.js";

const normalizeBooleanQuery = (value) => {
  if (typeof value === "boolean") {
    return value;
  }

  const normalized = String(value || "").trim().toLowerCase();
  return ["true", "1", "yes"].includes(normalized);
};

const toNotificationSummary = (notification, { resolvedTaskId = null } = {}) => {
  return {
    id: normalizeId(notification?._id),
    title: notification?.title || "",
    message: notification?.message || "",
    isRead: Boolean(notification?.isRead),
    entityModel: notification?.entityModel || null,
    entityId: normalizeId(notification?.entity),
    resolvedTaskId,
    createdAt: notification?.createdAt || null,
    isDeleted: Boolean(notification?.isDeleted),
  };
};

/**
 * GET /api/notifications
 *
 * @async
 * @function listNotifications
 * @param {import("express").Request & {
 *   user: { id: string; organization: string; department: string };
 *   validated: { query: Record<string, unknown> };
 * }} req - Express request with validated query.
 * @param {import("express").Response} res - Express response.
 * @param {import("express").NextFunction} next - Express next.
 * @returns {Promise<void>} Sends notification list response.
 * @throws {Error} Forwards unexpected errors to Express error handler.
 *
 * @description
 * Business Rules:
 * - Notifications are always scoped to the authenticated user (self-only).
 * - `includeDeleted` returns soft-deleted notifications when true.
 * - `unreadCount` is always calculated from non-deleted notifications.
 */
export const listNotifications = asyncHandler(async (req, res, next) => {
  try {
    const query = req.validated.query || {};
    const pagination = parsePagination(query);
    const userId = normalizeId(req.user.id);

    const filter = { user: userId };

    if (query.isRead !== undefined) {
      filter.isRead = normalizeBooleanQuery(query.isRead);
    }

    if (query.entityModel) {
      filter.entityModel = query.entityModel;
    }

    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) {
        filter.createdAt.$gte = new Date(String(query.from));
      }
      if (query.to) {
        filter.createdAt.$lte = new Date(String(query.to));
      }
    }

    const paginationResult = await Notification.paginate(filter, {
      ...pagination.paginateOptions,
      customFind: pagination.includeDeleted ? "findWithDeleted" : "find",
    });

    const docs = paginationResult.docs || [];

    const notifications = await Promise.all(
      docs.map(async (notification) => {
        const entityModel = notification?.entityModel || null;
        const entityId = normalizeId(notification?.entity);

        let resolvedTaskId = null;
        if (entityModel === "Task") {
          resolvedTaskId = entityId;
        } else if (entityModel === "TaskActivity" && entityId) {
          resolvedTaskId = await resolveTaskIdForParent({
            parentModel: "TaskActivity",
            parentId: entityId,
            session: null,
          });
        } else if (entityModel === "TaskComment" && entityId) {
          resolvedTaskId = await resolveTaskIdForParent({
            parentModel: "TaskComment",
            parentId: entityId,
            session: null,
          });
        }

        return toNotificationSummary(notification, { resolvedTaskId });
      })
    );

    const unreadCount = await Notification.countDocuments({
      user: userId,
      isRead: false,
      isDeleted: false,
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        notifications,
        pagination: buildPaginationMeta(paginationResult),
        unreadCount: Number(unreadCount || 0),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/notifications/:notificationId/read
 *
 * @async
 * @function markNotificationRead
 * @param {import("express").Request & {
 *   user: { id: string };
 *   validated: { params: { notificationId: string } };
 * }} req - Express request with validated params.
 * @param {import("express").Response} res - Express response.
 * @param {import("express").NextFunction} next - Express next.
 * @returns {Promise<void>} Sends updated notification response.
 * @throws {NotFoundError} When notification is missing or not owned by user.
 */
export const markNotificationRead = asyncHandler(async (req, res, next) => {
  try {
    const notificationId = req.validated.params.notificationId;
    const userId = normalizeId(req.user.id);

    const updated = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId, isDeleted: false },
      { isRead: true },
      { new: true }
    );

    if (!updated) {
      throw new NotFoundError("Notification not found");
    }

    const entityModel = updated?.entityModel || null;
    const entityId = normalizeId(updated?.entity);
    let resolvedTaskId = null;
    if (entityModel === "Task") {
      resolvedTaskId = entityId;
    } else if (entityModel === "TaskActivity" && entityId) {
      resolvedTaskId = await resolveTaskIdForParent({
        parentModel: "TaskActivity",
        parentId: entityId,
        session: null,
      });
    } else if (entityModel === "TaskComment" && entityId) {
      resolvedTaskId = await resolveTaskIdForParent({
        parentModel: "TaskComment",
        parentId: entityId,
        session: null,
      });
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Notification marked as read",
      data: {
        notification: toNotificationSummary(updated, { resolvedTaskId }),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/notifications/mark-all-read
 *
 * @async
 * @function markAllNotificationsRead
 * @param {import("express").Request & { user: { id: string } }} req - Express request.
 * @param {import("express").Response} res - Express response.
 * @param {import("express").NextFunction} next - Express next.
 * @returns {Promise<void>} Sends update summary.
 * @throws {Error} Forwards unexpected errors to Express error handler.
 */
export const markAllNotificationsRead = asyncHandler(async (req, res, next) => {
  try {
    const userId = normalizeId(req.user.id);

    const result = await Notification.updateMany(
      { user: userId, isRead: false, isDeleted: false },
      { isRead: true }
    );

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Notifications marked as read",
      data: {
        modifiedCount: Number(result.modifiedCount || 0),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/notifications/:notificationId
 *
 * @async
 * @function deleteNotification
 * @param {import("express").Request & {
 *   user: { id: string };
 *   validated: { params: { notificationId: string } };
 * }} req - Express request with validated params.
 * @param {import("express").Response} res - Express response.
 * @param {import("express").NextFunction} next - Express next.
 * @returns {Promise<void>} Sends delete result.
 * @throws {NotFoundError} When notification is missing or not owned by user.
 */
export const deleteNotification = asyncHandler(async (req, res, next) => {
  try {
    const notificationId = req.validated.params.notificationId;
    const userId = normalizeId(req.user.id);

    const deleted = await deleteNotificationService({
      notificationId,
      userId,
      deletedBy: userId,
      session: null,
    });

    if (!deleted) {
      throw new NotFoundError("Notification not found");
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Notification deleted",
    });
  } catch (error) {
    next(error);
  }
});

export default {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
};
