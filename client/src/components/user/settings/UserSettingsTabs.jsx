/**
 * @file User settings tab navigation (Profile/Account/Notifications/Appearance).
 */

import { memo } from "react";
import PropTypes from "prop-types";
import Paper from "@mui/material/Paper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";

const TABS = Object.freeze([
  { label: "Profile", icon: <PersonOutlineOutlinedIcon fontSize="small" /> },
  { label: "Account", icon: <ManageAccountsOutlinedIcon fontSize="small" /> },
  {
    label: "Notifications",
    icon: <NotificationsNoneOutlinedIcon fontSize="small" />,
  },
  { label: "Appearance", icon: <PaletteOutlinedIcon fontSize="small" /> },
]);

/**
 * User settings tabs component.
 *
 * @component
 * @param {{
 *   value: number;
 *   onChange: (nextValue: number) => void;
 * }} props - Component props.
 * @returns {JSX.Element} Rendered tabs.
 * @throws {never} This component does not throw.
 */
const UserSettingsTabs = ({ value, onChange }) => {
  return (
    <Paper variant="outlined" sx={{ px: 1 }}>
      <Tabs
        value={value}
        onChange={(_event, nextValue) => onChange(nextValue)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="User settings tabs"
      >
        {TABS.map((tab, index) => (
          <Tab
            key={tab.label}
            label={tab.label}
            icon={tab.icon}
            iconPosition="start"
            value={index}
          />
        ))}
      </Tabs>
    </Paper>
  );
};

UserSettingsTabs.propTypes = {
  value: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default memo(UserSettingsTabs);
