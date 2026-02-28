/**
 * @file Notifications menu (desktop) and fullscreen dialog (mobile).
 */

import { memo, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import MuiDialog from "../reusable/MuiDialog";
import { api, useGetNotificationsQuery, useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation } from "../../services/api";
import { resetUnreadCount, setUnreadCount } from "../../redux/features";

const normalizeId = (value) => String(value ?? "").trim();

const resolveNotificationRoute = (notification) => {
  const entityModel = notification?.entityModel || "";
  const entityId = normalizeId(notification?.entityId);
  const resolvedTaskId = normalizeId(notification?.resolvedTaskId);

  if (entityModel === "Task" && entityId) {
    return { path: `/dashboard/tasks/${entityId}`, state: { fromNotification: true } };
  }

  if (entityModel === "TaskActivity" && resolvedTaskId) {
    return {
      path: `/dashboard/tasks/${resolvedTaskId}`,
      state: {
        fromNotification: true,
        initialTaskTab: "Activities",
        includeDeleted: true,
        entityId,
      },
    };
  }

  if (entityModel === "TaskComment" && resolvedTaskId) {
    return {
      path: `/dashboard/tasks/${resolvedTaskId}`,
      state: {
        fromNotification: true,
        initialTaskTab: "Comments",
        includeDeleted: true,
        entityId,
      },
    };
  }

  if (entityModel === "Department" && entityId) {
    return { path: `/dashboard/departments/${entityId}`, state: { fromNotification: true } };
  }

  if (entityModel === "User" && entityId) {
    return { path: `/dashboard/users/${entityId}`, state: { fromNotification: true } };
  }

  if (entityModel === "Material" && entityId) {
    return { path: `/dashboard/materials/${entityId}`, state: { fromNotification: true } };
  }

  if (entityModel === "Vendor" && entityId) {
    return { path: `/dashboard/vendors/${entityId}`, state: { fromNotification: true } };
  }

  return null;
};

/**
 * Notification bell/menu component.
 *
 * @component
 * @param {{
 *   unreadCount: number;
 *   disabled?: boolean;
 * }} props - Component props.
 * @returns {JSX.Element} Rendered bell + menu/dialog.
 * @throws {never} This component does not throw.
 */
const NotificationsMenu = ({ unreadCount, disabled = false }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isBelow768 = useMediaQuery("(max-width:767.95px)");

  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const open = Boolean(anchorEl) || mobileOpen;

  const { data: notificationsResponse, isFetching } = useGetNotificationsQuery(
    { page: 1, limit: 20 },
    { skip: disabled || !open }
  );

  const [markRead] = useMarkNotificationReadMutation();
  const [markAll] = useMarkAllNotificationsReadMutation();

  const notifications = useMemo(() => {
    const payload = notificationsResponse?.data?.notifications;
    return Array.isArray(payload) ? payload : [];
  }, [notificationsResponse?.data?.notifications]);

  const serverUnreadCount = notificationsResponse?.data?.unreadCount;
  useEffect(() => {
    if (!open) {
      return;
    }

    if (serverUnreadCount === undefined || serverUnreadCount === null) {
      return;
    }

    dispatch(setUnreadCount(serverUnreadCount));
  }, [dispatch, open, serverUnreadCount]);

  const handleOpen = (event) => {
    if (disabled) {
      return;
    }

    if (isBelow768) {
      setMobileOpen(true);
      return;
    }

    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setMobileOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await markAll().unwrap();
    } finally {
      dispatch(resetUnreadCount());
      dispatch(api.util.invalidateTags(["Notification"]));
    }
  };

  const handleNotificationClick = async (notification) => {
    const notificationId = normalizeId(notification?.id);
    if (!notificationId) {
      return;
    }

    try {
      if (!notification?.isRead) {
        await markRead(notificationId).unwrap();
      }
    } finally {
      dispatch(api.util.invalidateTags(["Notification"]));
    }

    const destination = resolveNotificationRoute(notification);
    if (destination) {
      navigate(destination.path, { state: destination.state });
    }

    handleClose();
  };

  const content = (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        width: isBelow768 ? "100%" : 380,
        height: isBelow768 ? "100vh" : 520,
        maxHeight: isBelow768 ? "100vh" : 520,
        overflow: "hidden",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 2, py: 1.5 }}
      >
        {isBelow768 ? (
          <IconButton aria-label="Close notifications" onClick={handleClose}>
            <ArrowBackOutlinedIcon />
          </IconButton>
        ) : null}

        <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>
          Notifications
        </Typography>

        {isFetching ? <CircularProgress size={18} /> : null}
      </Stack>

      <Divider />

      <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        {notifications.length === 0 && !isFetching ? (
          <Box sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              No notifications.
            </Typography>
          </Box>
        ) : (
          <List dense disablePadding>
            {notifications.map((notification) => (
              <ListItemButton
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                sx={{ alignItems: "flex-start" }}
              >
                <ListItemText
                  primary={notification.title}
                  secondary={notification.message}
                  primaryTypographyProps={{
                    variant: "body2",
                    fontWeight: notification.isRead ? 500 : 700,
                    noWrap: true,
                  }}
                  secondaryTypographyProps={{
                    variant: "caption",
                    color: "text.secondary",
                    noWrap: true,
                  }}
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>

      <Divider />

      <Box sx={{ p: 1.5 }}>
        <Button
          variant="text"
          fullWidth
          onClick={handleMarkAllRead}
          disabled={disabled || notifications.length === 0}
        >
          Mark all as read
        </Button>
      </Box>
    </Box>
  );

  return (
    <>
      <Tooltip title={disabled ? "Notifications disabled" : "Notifications"}>
        <span>
          <IconButton
            aria-label="Open notifications"
            onClick={handleOpen}
            disabled={disabled}
          >
            <Badge
              color="error"
              badgeContent={unreadCount}
              invisible={!unreadCount}
              max={99}
            >
              <NotificationsNoneOutlinedIcon />
            </Badge>
          </IconButton>
        </span>
      </Tooltip>

      {isBelow768 ? (
        <MuiDialog
          open={mobileOpen}
          onClose={handleClose}
          title={null}
          fullScreen
          maxWidth="xl"
          fullWidth
          showCloseButton={false}
        >
          {content}
        </MuiDialog>
      ) : (
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          PaperProps={{ sx: { mt: 1, p: 0, overflow: "hidden" } }}
          transformOrigin={{ horizontal: "right", vertical: "top" }}
          anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        >
          {content}
        </Menu>
      )}
    </>
  );
};

export default memo(NotificationsMenu);
