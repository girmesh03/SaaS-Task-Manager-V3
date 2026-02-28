/**
 * @file Appearance preferences settings (theme/date/time/timezone/language).
 */

import { memo, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import { toast } from "react-toastify";
import { useUpdateUserPreferencesMutation } from "../../../services/api";
import { patchCurrentUser } from "../../../redux/features";
import {
  DEFAULT_USER_PREFERENCES,
  PREFERENCE_DATE_FORMATS,
  PREFERENCE_THEME_MODES,
  PREFERENCE_TIME_FORMATS,
} from "../../../utils/constants";
import { MuiSelectAutocomplete, MuiTextField } from "../../reusable";

const mergePreferences = (preferences) => {
  const current = preferences && typeof preferences === "object" ? preferences : {};

  return {
    ...DEFAULT_USER_PREFERENCES,
    ...current,
    notifications: {
      ...DEFAULT_USER_PREFERENCES.notifications,
      ...(current.notifications || {}),
      emailEvents: {
        ...DEFAULT_USER_PREFERENCES.notifications.emailEvents,
        ...(current.notifications?.emailEvents || {}),
      },
      inAppEvents: {
        ...DEFAULT_USER_PREFERENCES.notifications.inAppEvents,
        ...(current.notifications?.inAppEvents || {}),
      },
    },
    appearance: {
      ...DEFAULT_USER_PREFERENCES.appearance,
      ...(current.appearance || {}),
    },
  };
};

const DATE_FORMAT_LABELS = Object.freeze({
  MDY: "MM/DD/YYYY",
  DMY: "DD/MM/YYYY",
  YMD: "YYYY-MM-DD",
});

/**
 * Appearance preferences form.
 *
 * @component
 * @param {{ user: Record<string, unknown> | null }} props - Component props.
 * @returns {JSX.Element} Rendered appearance settings.
 * @throws {never} Component rendering does not throw.
 */
const AppearanceSettingsForm = ({ user }) => {
  const dispatch = useDispatch();
  const [updatePreferences, updateState] = useUpdateUserPreferencesMutation();

  const merged = useMemo(() => mergePreferences(user?.preferences), [user?.preferences]);
  const [draftAppearance, setDraftAppearance] = useState(null);
  const appearance = draftAppearance || merged.appearance;

  const themeOptions = useMemo(
    () =>
      PREFERENCE_THEME_MODES.map((value) => ({
        value,
        label: value === "SYSTEM" ? "System" : value === "LIGHT" ? "Light" : "Dark",
      })),
    [],
  );
  const dateFormatOptions = useMemo(
    () =>
      PREFERENCE_DATE_FORMATS.map((value) => ({
        value,
        label: DATE_FORMAT_LABELS[value] || value,
      })),
    [],
  );
  const timeFormatOptions = useMemo(
    () =>
      PREFERENCE_TIME_FORMATS.map((value) => ({
        value,
        label: value === "24H" ? "24-hour" : "12-hour",
      })),
    [],
  );

  const isSaving = Boolean(updateState.isLoading);

  const handleSave = async () => {
    if (!user?.id) {
      toast.error("Missing user context.");
      return;
    }

    try {
      const response = await updatePreferences({
        userId: user.id,
        body: {
          preferences: {
            appearance,
          },
        },
      }).unwrap();

      const nextPreferences = response?.data?.preferences;
      if (nextPreferences) {
        dispatch(patchCurrentUser({ preferences: nextPreferences }));
      }

      setDraftAppearance(null);
      toast.success("Appearance preferences updated");
    } catch (error) {
      const message =
        error?.data?.message || error?.message || "Failed to update preferences.";
      toast.error(message);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Stack spacing={2}>
        <Stack spacing={0.25}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Appearance
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Theme and formatting preferences apply immediately across the dashboard.
          </Typography>
        </Stack>

        <Divider />

        <Grid container spacing={1.25}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <MuiSelectAutocomplete
              value={appearance.themeMode || DEFAULT_USER_PREFERENCES.appearance.themeMode}
              onChange={(_event, value) =>
                setDraftAppearance((currentDraft) => ({
                  ...(currentDraft || merged.appearance),
                  themeMode: value || "SYSTEM",
                }))
              }
              options={themeOptions}
              valueMode="id"
              placeholder="Theme"
              startAdornment={<PaletteOutlinedIcon fontSize="small" />}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <MuiSelectAutocomplete
              value={appearance.dateFormat || DEFAULT_USER_PREFERENCES.appearance.dateFormat}
              onChange={(_event, value) =>
                setDraftAppearance((currentDraft) => ({
                  ...(currentDraft || merged.appearance),
                  dateFormat: value || "MDY",
                }))
              }
              options={dateFormatOptions}
              valueMode="id"
              placeholder="Date format"
              startAdornment={<CalendarMonthOutlinedIcon fontSize="small" />}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <MuiSelectAutocomplete
              value={appearance.timeFormat || DEFAULT_USER_PREFERENCES.appearance.timeFormat}
              onChange={(_event, value) =>
                setDraftAppearance((currentDraft) => ({
                  ...(currentDraft || merged.appearance),
                  timeFormat: value || "12H",
                }))
              }
              options={timeFormatOptions}
              valueMode="id"
              placeholder="Time format"
              startAdornment={<ScheduleOutlinedIcon fontSize="small" />}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <MuiTextField
              placeholder="Timezone (e.g. UTC)"
              value={appearance.timezone || ""}
              onChange={(event) =>
                setDraftAppearance((currentDraft) => ({
                  ...(currentDraft || merged.appearance),
                  timezone: event.target.value,
                }))
              }
              startAdornment={<PublicOutlinedIcon fontSize="small" />}
              reserveHelperTextSpace={false}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <MuiTextField
              placeholder="Language (e.g. en, en-US)"
              value={appearance.language || ""}
              onChange={(event) =>
                setDraftAppearance((currentDraft) => ({
                  ...(currentDraft || merged.appearance),
                  language: event.target.value,
                }))
              }
              startAdornment={<LanguageOutlinedIcon fontSize="small" />}
              reserveHelperTextSpace={false}
              fullWidth
            />
          </Grid>
        </Grid>

        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button
            variant="outlined"
            onClick={() => setDraftAppearance(null)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={isSaving}>
            Save Changes
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};

AppearanceSettingsForm.propTypes = {
  user: PropTypes.object,
};

AppearanceSettingsForm.defaultProps = {
  user: null,
};

export default memo(AppearanceSettingsForm);
