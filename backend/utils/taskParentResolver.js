/**
 * @file Task-parent resolution helpers.
 *
 * This module centralizes parent traversal used by activities/comments/attachments/notifications
 * to resolve the owning task id for navigation and cascade behaviors.
 */

import { TaskActivity, TaskComment } from "../models/index.js";
import { normalizeId } from "./helpers.js";

/**
 * Resolves the root Task id for a task-domain parent reference.
 *
 * Supported parent models:
 * - Task
 * - TaskActivity (may be nested)
 * - TaskComment (may be nested)
 *
 * @async
 * @function resolveTaskIdForParent
 * @param {{
 *   parentModel: "Task" | "TaskActivity" | "TaskComment";
 *   parentId: string | import("mongoose").Types.ObjectId;
 *   session?: import("mongoose").ClientSession | null;
 *   maxDepth?: number;
 * }} options - Parent reference options.
 * @returns {Promise<string | null>} Resolved task id or null when unresolved.
 * @throws {never} Returns null when traversal fails.
 */
export const resolveTaskIdForParent = async ({
  parentModel,
  parentId,
  session = null,
  maxDepth = 6,
}) => {
  const model = String(parentModel || "");
  const id = normalizeId(parentId);

  if (!model || !id) {
    return null;
  }

  if (model === "Task") {
    return id;
  }

  if (model === "TaskActivity") {
    const query = TaskActivity.findById(id).withDeleted().select("parent parentModel");
    if (session) {
      query.session(session);
    }

    const activity = await query.exec();
    if (!activity) {
      return null;
    }

    return resolveTaskIdForParent({
      parentModel: activity.parentModel,
      parentId: activity.parent,
      session,
      maxDepth,
    });
  }

  if (model === "TaskComment") {
    let cursorQuery = TaskComment.findById(id).withDeleted().select("parent parentModel");
    if (session) {
      cursorQuery = cursorQuery.session(session);
    }

    let cursor = await cursorQuery.exec();
    for (let depth = 0; depth < Math.max(1, Number(maxDepth || 6)) && cursor; depth += 1) {
      if (cursor.parentModel === "Task") {
        return normalizeId(cursor.parent);
      }

      if (cursor.parentModel === "TaskActivity") {
        return resolveTaskIdForParent({
          parentModel: "TaskActivity",
          parentId: cursor.parent,
          session,
          maxDepth,
        });
      }

      if (cursor.parentModel !== "TaskComment") {
        return null;
      }

      let nextQuery = TaskComment.findById(cursor.parent)
        .withDeleted()
        .select("parent parentModel");
      if (session) {
        nextQuery = nextQuery.session(session);
      }

      cursor = await nextQuery.exec();
    }

    return null;
  }

  return null;
};

export default {
  resolveTaskIdForParent,
};

