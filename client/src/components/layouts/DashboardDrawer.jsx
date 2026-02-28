/**
 * @file Dashboard drawer (sidebar navigation and org summary).
 */

import { memo, useMemo } from "react";
import { NavLink, useLocation } from "react-router";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { MuiAppIconLogo } from "../reusable";
import { LAYOUT_DIMENSIONS, UI_PLACEHOLDERS } from "../../utils/constants";
import { DASHBOARD_NAV_SECTIONS } from "../../utils/dashboardLayoutConfig";

/**
 * Dashboard drawer component.
 *
 * Organization switching is intentionally removed to reduce multi-tenant
 * complexity and enforce server-side organization scoping.
 *
 * @component
 * @param {{
 *   mobileOpen: boolean;
 *   onMobileClose: () => void;
 *   onNavigate: () => void;
 *   organizationName: string;
 *   departmentName: string;
 *   isSuperAdmin: boolean;
 * }} props - Component props.
 * @returns {JSX.Element} Rendered drawer(s).
 * @throws {never} This component does not throw.
 */
const DashboardDrawer = ({
  mobileOpen,
  onMobileClose,
  onNavigate,
  organizationName,
  departmentName,
  isSuperAdmin,
}) => {
  const location = useLocation();

  const sections = useMemo(() => {
    return DASHBOARD_NAV_SECTIONS.map((section) => ({
      ...section,
      items: (section.items || []).filter(
        (item) => !item.requiresSuperAdmin || isSuperAdmin
      ),
    })).filter((section) => (section.items || []).length > 0);
  }, [isSuperAdmin]);

  const drawerContent = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Stack
        direction="row"
        spacing={1.25}
        alignItems="center"
        sx={{ px: 2, py: 2.5 }}
      >
        <MuiAppIconLogo />
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          TaskManager
        </Typography>
      </Stack>

      <Box sx={{ px: 2, pb: 2 }}>
        <Paper variant="outlined" sx={{ p: 1.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {organizationName || "Organization"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {departmentName || "Department"}
          </Typography>
        </Paper>
      </Box>

      <Divider />

      <Box sx={{ flex: 1, overflowY: "auto", px: 1, py: 1 }}>
        {sections.map((section) => (
          <List
            key={section.title}
            dense
            subheader={
              <ListSubheader component="div" disableSticky>
                {section.title}
              </ListSubheader>
            }
          >
            {(section.items || []).map((item) => {
              const pathname = location.pathname || "";
              const isSelected =
                item.to === "/dashboard"
                  ? pathname === item.to
                  : pathname.startsWith(item.to);

              return (
                <ListItem key={item.label} disablePadding>
                  <ListItemButton
                    component={NavLink}
                    to={item.to}
                    selected={isSelected}
                    onClick={onNavigate}
                    sx={{ borderRadius: 1.5 }}
                  >
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <item.Icon />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="body2" component="span">
                            {item.label}
                          </Typography>
                          {item.showBadge ? (
                            <Box
                              component="span"
                              sx={{
                                px: 0.75,
                                py: 0.125,
                                borderRadius: 999,
                                bgcolor: "primary.main",
                                color: "primary.contrastText",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                lineHeight: 1.4,
                              }}
                            >
                              {UI_PLACEHOLDERS.TASK_BADGE_COUNT}
                            </Box>
                          ) : null}
                        </Stack>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        ))}
      </Box>
    </Box>
  );

  return (
    <>
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", md: "block" },
          width: LAYOUT_DIMENSIONS.DASHBOARD_DRAWER_WIDTH_PX,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: LAYOUT_DIMENSIONS.DASHBOARD_DRAWER_WIDTH_PX,
            boxSizing: "border-box",
            borderRight: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: LAYOUT_DIMENSIONS.DASHBOARD_DRAWER_WIDTH_PX,
            boxSizing: "border-box",
            bgcolor: "background.paper",
            backgroundImage: "none",
          },
        }}
      >
        {drawerContent}
      </Drawer>
    </>
  );
};

export default memo(DashboardDrawer);

