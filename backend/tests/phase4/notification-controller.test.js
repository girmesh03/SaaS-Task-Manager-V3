import Notification from "../../models/Notification.js";
import TaskActivity from "../../models/TaskActivity.js";
import TaskComment from "../../models/TaskComment.js";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../controllers/notificationController.js";
import {
  assert,
  cleanupPhase4Fixture,
  createPhase4Fixture,
  createProjectTaskDoc,
  runController,
  setupDb,
  teardownDb,
} from "./test-helpers.js";

const main = async () => {
  await setupDb();
  const fixture = await createPhase4Fixture();

  let failure = null;

  try {
    const task = await createProjectTaskDoc({ fixture, watcherIds: [fixture.watcher._id] });

    const activity = await TaskActivity.create({
      parent: task._id,
      parentModel: "Task",
      activity: "Initial activity",
      materials: [],
      attachments: [],
      organization: fixture.organization._id,
      department: fixture.department._id,
      createdBy: fixture.actor._id,
    });

    const comment = await TaskComment.create({
      parent: task._id,
      parentModel: "Task",
      comment: "Initial comment",
      mentions: [],
      depth: 0,
      attachments: [],
      organization: fixture.organization._id,
      department: fixture.department._id,
      createdBy: fixture.actor._id,
    });

    const actorNotifTask = await Notification.create({
      title: "Task created",
      message: "A task was created",
      user: fixture.actor._id,
      organization: fixture.organization._id,
      department: fixture.department._id,
      entityModel: "Task",
      entity: task._id,
      isRead: false,
    });

    const actorNotifActivity = await Notification.create({
      title: "New activity",
      message: "An activity was added",
      user: fixture.actor._id,
      organization: fixture.organization._id,
      department: fixture.department._id,
      entityModel: "TaskActivity",
      entity: activity._id,
      isRead: false,
    });

    const actorNotifComment = await Notification.create({
      title: "New comment",
      message: "A comment was added",
      user: fixture.actor._id,
      organization: fixture.organization._id,
      department: fixture.department._id,
      entityModel: "TaskComment",
      entity: comment._id,
      isRead: false,
    });

    const watcherNotif = await Notification.create({
      title: "Watcher notification",
      message: "Should not be visible to actor",
      user: fixture.watcher._id,
      organization: fixture.organization._id,
      department: fixture.department._id,
      entityModel: "Task",
      entity: task._id,
      isRead: false,
    });

    // list is self-only + includes resolvedTaskId when needed
    const resList = await runController(listNotifications, {
      user: fixture.actor,
      validated: {
        params: {},
        body: {},
        query: { page: 1, limit: 20 },
      },
    });

    assert(resList.statusCode === 200, "Expected 200 listNotifications");
    const listData = resList.payload?.data;
    assert(Array.isArray(listData?.notifications), "Expected notifications array");
    assert(
      listData.notifications.length === 3,
      `Expected 3 actor notifications, got ${listData.notifications.length}`
    );
    assert(
      Number(listData.unreadCount) === 3,
      `Expected unreadCount 3, got ${listData.unreadCount}`
    );

    const byEntityModel = new Map(
      listData.notifications.map((n) => [String(n.entityModel || ""), n])
    );
    assert(byEntityModel.get("Task")?.resolvedTaskId === task._id.toString(), "Expected Task resolvedTaskId");
    assert(
      byEntityModel.get("TaskActivity")?.resolvedTaskId === task._id.toString(),
      "Expected TaskActivity resolvedTaskId"
    );
    assert(
      byEntityModel.get("TaskComment")?.resolvedTaskId === task._id.toString(),
      "Expected TaskComment resolvedTaskId"
    );

    // mark read affects only own notification
    const resMark = await runController(markNotificationRead, {
      user: fixture.actor,
      validated: {
        params: { notificationId: actorNotifTask._id.toString() },
        body: {},
        query: {},
      },
    });
    assert(resMark.statusCode === 200, "Expected 200 markNotificationRead");

    const actorNotifTaskUpdated = await Notification.findById(actorNotifTask._id).withDeleted();
    assert(Boolean(actorNotifTaskUpdated?.isRead), "Expected notification to be read");

    const watcherNotifStillUnread = await Notification.findById(watcherNotif._id).withDeleted();
    assert(!watcherNotifStillUnread?.isRead, "Expected watcher notification to remain unread");

    // mark all read affects only own notifications
    const resMarkAll = await runController(markAllNotificationsRead, {
      user: fixture.actor,
      validated: { params: {}, body: {}, query: {} },
    });
    assert(resMarkAll.statusCode === 200, "Expected 200 markAllNotificationsRead");

    const unreadActorAfter = await Notification.countDocuments({
      user: fixture.actor._id,
      isRead: false,
      isDeleted: false,
    });
    assert(Number(unreadActorAfter) === 0, "Expected actor unreadCount to be 0 after mark-all");

    const unreadWatcherAfter = await Notification.countDocuments({
      user: fixture.watcher._id,
      isRead: false,
      isDeleted: false,
    });
    assert(Number(unreadWatcherAfter) === 1, "Expected watcher unreadCount to remain 1 after actor mark-all");

    // delete affects only own notification
    const resDelete = await runController(deleteNotification, {
      user: fixture.actor,
      validated: {
        params: { notificationId: actorNotifActivity._id.toString() },
        body: {},
        query: {},
      },
    });
    assert(resDelete.statusCode === 200, "Expected 200 deleteNotification");

    const deletedActorNotif = await Notification.findById(actorNotifActivity._id).withDeleted();
    assert(Boolean(deletedActorNotif?.isDeleted), "Expected actor notification to be soft-deleted");

    const watcherNotifStillPresent = await Notification.findById(watcherNotif._id).withDeleted();
    assert(!watcherNotifStillPresent?.isDeleted, "Expected watcher notification to remain not deleted");

    // Defensive: attempting to delete someone else's notification should not delete it
    try {
      await runController(deleteNotification, {
        user: fixture.actor,
        validated: {
          params: { notificationId: watcherNotif._id.toString() },
          body: {},
          query: {},
        },
      });
      throw new Error("Expected deleteNotification to fail for non-owned notification");
    } catch (error) {
      assert(error?.name === "NotFoundError", "Expected NotFoundError for non-owned delete attempt");
    }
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
  console.log("notification-controller.test.js passed");
};

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("notification-controller.test.js failed", error);
  process.exit(1);
});
