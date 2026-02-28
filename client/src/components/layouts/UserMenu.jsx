/**
 * @file Dashboard user menu (profile/account/preferences/logout).
 */

import { memo, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import useAuth from "../../hooks/useAuth";

/**
 * User menu component.
 *
 * @component
 * @param {{
 *   user: {
 *     id: string | null;
 *     fullName: string;
 *     email: string;
 *     avatarUrl: string;
 *   };
 * }} props - Component props.
 * @returns {JSX.Element} Rendered user menu trigger + menu.
 * @throws {never} This component does not throw.
 */
const UserMenu = ({ user }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const displayName = useMemo(() => user?.fullName || "User", [user?.fullName]);
  const userId = user?.id || "";

  const handleClose = () => setAnchorEl(null);

  const handleNavigate = (path) => {
    navigate(path);
    handleClose();
  };

  const handleLogout = async () => {
    await logout();
    handleClose();
    navigate("/login");
  };

  return (
    <>
      <IconButton
        aria-label="Open user menu"
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        {user?.avatarUrl ? (
          <Avatar
            src={user.avatarUrl}
            alt={displayName}
            sx={{ width: 30, height: 30 }}
          />
        ) : (
          <Avatar sx={{ width: 30, height: 30 }}>
            <AccountCircleOutlinedIcon fontSize="small" />
          </Avatar>
        )}
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{ sx: { width: 280, p: 0 } }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <Box sx={{ px: 2, py: 1.5, overflowX: "hidden" }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            {user?.avatarUrl ? (
              <Avatar src={user.avatarUrl} alt={displayName} />
            ) : (
              <Avatar>
                <AccountCircleOutlinedIcon />
              </Avatar>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" noWrap>
                {displayName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {user?.email || ""}
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Divider />

        <List dense disablePadding>
          <ListItemButton
            onClick={() => handleNavigate(`/dashboard/users/${userId}/settings/0`)}
            disabled={!userId}
          >
            <ListItemText primary="Profile" />
          </ListItemButton>
          <ListItemButton
            onClick={() => handleNavigate(`/dashboard/users/${userId}/settings/1`)}
            disabled={!userId}
          >
            <ListItemText primary="Account" />
          </ListItemButton>
          <ListItemButton
            onClick={() => handleNavigate(`/dashboard/users/${userId}/settings/2`)}
            disabled={!userId}
          >
            <ListItemText primary="Notifications" />
          </ListItemButton>
          <ListItemButton
            onClick={() => handleNavigate(`/dashboard/users/${userId}/settings/3`)}
            disabled={!userId}
          >
            <ListItemText primary="Appearance" />
          </ListItemButton>
        </List>

        <Divider />

        <List dense disablePadding>
          <ListItemButton onClick={handleLogout}>
            <ListItemText primary="Logout" />
          </ListItemButton>
        </List>
      </Menu>
    </>
  );
};

export default memo(UserMenu);

