/**
 * @file Dashboard mobile bottom navigation and FAB.
 */

import { memo, useMemo } from "react";
import AddIcon from "@mui/icons-material/Add";
import { MuiBottomNavigation, MuiFAB } from "../reusable";
import { DASHBOARD_BOTTOM_NAV_ACTIONS } from "../../utils/dashboardLayoutConfig";
import { LAYOUT_DIMENSIONS } from "../../utils/constants";

/**
 * Dashboard mobile navigation component (bottom nav + create-task FAB).
 *
 * @component
 * @param {{
 *   visible: boolean;
 *   value: "dashboard" | "tasks" | "users" | "profile";
 *   onChange: (event: unknown, nextValue: "dashboard" | "tasks" | "users" | "profile") => void;
 *   onCreateTask: () => void;
 * }} props - Component props.
 * @returns {JSX.Element | null} Rendered mobile navigation controls.
 * @throws {never} This component does not throw.
 */
const DashboardMobileNav = ({ visible, value, onChange, onCreateTask }) => {
  const actions = useMemo(
    () =>
      DASHBOARD_BOTTOM_NAV_ACTIONS.map((action) => ({
        value: action.value,
        label: action.label,
        icon: <action.Icon fontSize="small" />,
      })),
    [],
  );

  if (!visible) {
    return null;
  }

  return (
    <>
      <MuiBottomNavigation
        value={value}
        onChange={onChange}
        actions={actions}
        showLabels
        sx={{ minHeight: LAYOUT_DIMENSIONS.MOBILE_BOTTOM_NAV_HEIGHT_PX }}
      />

      <MuiFAB
        aria-label="Create task"
        onClick={onCreateTask}
        size="small"
        sx={{
          position: "fixed",
          left: "50%",
          transform: "translateX(-50%)",
          bottom:
            (LAYOUT_DIMENSIONS.MOBILE_BOTTOM_NAV_HEIGHT_PX -
              LAYOUT_DIMENSIONS.MOBILE_FAB_SIZE_PX +
              56) /
            2,
          // Ensure FAB never overlays the drawer while still sitting above the bottom nav.
          zIndex: (theme) => theme.zIndex.drawer - 1,
        }}
      >
        <AddIcon />
      </MuiFAB>
    </>
  );
};

export default memo(DashboardMobileNav);

