/**
 * @file Application theme provider composition.
 * @throws {never} Module initialization does not throw.
 */
import { useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { ThemeProvider, createTheme, useColorScheme } from "@mui/material/styles";
import { useSelector } from "react-redux";

import {
  inputsCustomizations,
  dataDisplayCustomizations,
  feedbackCustomizations,
  navigationCustomizations,
  surfacesCustomizations,
  chartsCustomizations,
  dataGridCustomizations,
  datePickersCustomizations,
} from "./customizations";

import { colorSchemes, typography, shadows, shape } from "./themePrimitives";
import { selectCurrentUser } from "../redux/features";
import { DEFAULT_USER_PREFERENCES, STORAGE_KEYS } from "../utils/constants";

const toMuiMode = (preferenceMode) => {
  const normalized = String(preferenceMode || "").trim().toUpperCase();
  if (normalized === "LIGHT") return "light";
  if (normalized === "DARK") return "dark";
  return "system";
};

/**
 * Syncs the MUI color scheme mode with user preference changes.
 *
 * @param {{ preferenceMode: string }} props - Sync props.
 * @returns {null} This component renders nothing.
 * @throws {never} This component does not throw.
 */
const ThemeModeSync = ({ preferenceMode }) => {
  const { mode, setMode } = useColorScheme();

  useEffect(() => {
    const next = toMuiMode(preferenceMode);
    if (!mode || mode === next) {
      return;
    }

    setMode(next);
  }, [mode, preferenceMode, setMode]);

  return null;
};

/**
 * Wraps children with the application MUI theme provider.
 *
 * @param {{ children: React.ReactNode }} props - Theme wrapper props.
 * @returns {JSX.Element} Theme provider element.
 * @throws {never} This component does not throw.
 */
function AppTheme(props) {
  const { children } = props;
  const user = useSelector(selectCurrentUser);

  const preferenceMode =
    user?.preferences?.appearance?.themeMode ||
    DEFAULT_USER_PREFERENCES.appearance.themeMode;

  const theme = useMemo(
    () =>
      createTheme({
        cssVariables: {
          colorSchemeSelector: "data-mui-color-scheme",
          cssVarPrefix: "template",
        },
        colorSchemes,
        typography,
        shadows,
        shape,
        components: {
          ...inputsCustomizations,
          ...dataDisplayCustomizations,
          ...feedbackCustomizations,
          ...navigationCustomizations,
          ...surfacesCustomizations,
          ...chartsCustomizations,
          ...dataGridCustomizations,
          ...datePickersCustomizations,
        },
      }),
    []
  );

  return (
    <ThemeProvider
      theme={theme}
      defaultMode={toMuiMode(preferenceMode)}
      modeStorageKey={STORAGE_KEYS.THEME_MODE}
      disableTransitionOnChange
    >
      <ThemeModeSync preferenceMode={preferenceMode} />
      {children}
    </ThemeProvider>
  );
}

AppTheme.propTypes = {
  children: PropTypes.node,
};

export default AppTheme;
