/**
 * @file Dashboard application layout shell.
 */

import { useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate, useNavigation } from "react-router";
import { useSelector } from "react-redux";
import Box from "@mui/material/Box";
import useMediaQuery from "@mui/material/useMediaQuery";
import { MuiBackdrop } from "../reusable";
import useAuth from "../../hooks/useAuth";
import { selectNotificationUnreadCount } from "../../redux/features";
import { LAYOUT_DIMENSIONS, USER_ROLES } from "../../utils/constants";
import { capitalizeFirstCharacter } from "../../utils/helpers";
import {
  getDashboardBottomNavValue,
  getDashboardPageTitle,
} from "../../utils/dashboardLayoutConfig";
import DashboardAppBar from "./DashboardAppBar";
import DashboardDrawer from "./DashboardDrawer";
import DashboardMobileNav from "./DashboardMobileNav";
import GlobalSearchDialog from "./GlobalSearchDialog";

/**
 * Dashboard route layout with app bar, drawer, and mobile bottom navigation.
 *
 * @returns {JSX.Element} Dashboard layout element.
 * @throws {never} This component does not throw.
 */
const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const isNavigating = navigation.state !== "idle";

  const { user, userId } = useAuth();
  const isBelow768 = useMediaQuery("(max-width:767.95px)");
  const unreadCount = useSelector(selectNotificationUnreadCount);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const currentUser = useMemo(
    () => ({
      name: user?.fullName || user?.firstName || "User",
      role: user?.role || "Member",
      organization: capitalizeFirstCharacter(
        user?.organizationName || user?.organization?.name || "Organization"
      ),
      department: capitalizeFirstCharacter(
        user?.departmentName || user?.department?.name || "Department"
      ),
      isPlatformOrgUser: Boolean(user?.isPlatformOrgUser),
    }),
    [user]
  );

  const pageTitle = useMemo(
    () => getDashboardPageTitle(location.pathname),
    [location.pathname],
  );
  const bottomNavValue = useMemo(
    () => getDashboardBottomNavValue(location.pathname),
    [location.pathname],
  );

  const isSuperAdmin = user?.role === USER_ROLES.SUPER_ADMIN;
  const notificationsDisabled =
    user?.preferences?.notifications?.inAppEnabled === false;

  const toggleMobileDrawer = () => setMobileDrawerOpen((prev) => !prev);

  const handleDrawerNavigate = () => setMobileDrawerOpen(false);

  const handleBottomNavigationChange = (_event, nextValue) => {
    if (nextValue === "profile") {
      if (userId) {
        navigate(`/dashboard/users/${userId}/settings/0`);
      }
      return;
    }

    const pathMap = {
      dashboard: "/dashboard",
      tasks: "/dashboard/tasks",
      users: "/dashboard/users",
    };

    const destination = pathMap[nextValue];
    if (destination) {
      navigate(destination);
    }
  };

  const handleCreateTask = () => {
    navigate("/dashboard/tasks", { state: { openCreateTask: true } });
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        overflow: "hidden",
        bgcolor: "background.default",
      }}
    >
      <DashboardAppBar
        title={pageTitle}
        onOpenDrawer={toggleMobileDrawer}
        onOpenSearch={() => setGlobalSearchOpen(true)}
        unreadCount={unreadCount}
        notificationsDisabled={notificationsDisabled}
        user={user}
      />

      <DashboardDrawer
        mobileOpen={mobileDrawerOpen}
        onMobileClose={() => setMobileDrawerOpen(false)}
        onNavigate={handleDrawerNavigate}
        organizationName={currentUser.organization}
        departmentName={currentUser.department}
        isSuperAdmin={Boolean(isSuperAdmin)}
      />

      <Box
        component="main"
        sx={{
          ml: { md: `${LAYOUT_DIMENSIONS.DASHBOARD_DRAWER_WIDTH_PX}px` },
          mt: `${LAYOUT_DIMENSIONS.APP_BAR_HEIGHT_REM}rem`,
          height: `calc(100vh - ${LAYOUT_DIMENSIONS.APP_BAR_HEIGHT_REM}rem)`,
          maxHeight: `calc(100vh - ${LAYOUT_DIMENSIONS.APP_BAR_HEIGHT_REM}rem)`,
          overflowY: "auto",
          px: { xs: 2, md: 3 },
        }}
      >
        <Box
          sx={{
            pt: 2,
            pb: {
              xs: isBelow768
                ? LAYOUT_DIMENSIONS.MOBILE_BOTTOM_NAV_HEIGHT_PX + 24
                : 3,
              md: 3,
            },
          }}
        >
          {isNavigating && <MuiBackdrop open={isNavigating} />}
          <Outlet />
        </Box>
      </Box>

      <DashboardMobileNav
        visible={isBelow768}
        value={bottomNavValue}
        onChange={handleBottomNavigationChange}
        onCreateTask={handleCreateTask}
      />

      <GlobalSearchDialog
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
      />
    </Box>
  );
};

export default DashboardLayout;
