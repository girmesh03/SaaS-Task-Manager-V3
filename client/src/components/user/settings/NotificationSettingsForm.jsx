/**
 * @file Notification preferences settings (email + in-app).
 */

import { memo, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { toast } from "react-toastify";
import { useUpdateUserPreferencesMutation } from "../../../services/api";
import { patchCurrentUser, resetUnreadCount } from "../../../redux/features";
import {
  DEFAULT_USER_PREFERENCES,
  PREFERENCE_NOTIFICATION_EVENT_KEYS,
} from "../../../utils/constants";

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

/**
 * Notification preferences form.
 *
 * @component
 * @param {{ user: Record<string, unknown> | null }} props - Component props.
 * @returns {JSX.Element} Rendered notification preferences form.
 * @throws {never} Component rendering does not throw.
 */
const NotificationSettingsForm = ({ user }) => {
  const dispatch = useDispatch();
  const [updatePreferences, updateState] = useUpdateUserPreferencesMutation();

  const merged = useMemo(() => mergePreferences(user?.preferences), [user?.preferences]);

  const [draftNotifications, setDraftNotifications] = useState(null);

  const notifications = draftNotifications || merged.notifications;

  const isSaving = Boolean(updateState.isLoading);

  const handleToggle = (key) => (event) => {
    const checked = event.target.checked;
    setDraftNotifications((currentDraft) => {
      const base = currentDraft || merged.notifications;
      return { ...base, [key]: checked };
    });
  };

  const handleEventToggle = (channel, eventKey) => (event) => {
    const checked = event.target.checked;
    setDraftNotifications((currentDraft) => {
      const base = currentDraft || merged.notifications;

      return {
        ...base,
        [channel]: {
          ...(base[channel] || {}),
          [eventKey]: checked,
        },
      };
    });
  };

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
            notifications,
          },
        },
      }).unwrap();

      const nextPreferences = response?.data?.preferences;
      if (nextPreferences) {
        dispatch(patchCurrentUser({ preferences: nextPreferences }));
      }

      if (notifications.inAppEnabled === false) {
        dispatch(resetUnreadCount());
      }

      setDraftNotifications(null);
      toast.success("Notification preferences updated");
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
            Notifications
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Control which events send email and in-app notifications.
          </Typography>
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography variant="body2" color="text.secondary">
                  In-app enabled
                </Typography>
                <Switch
                  checked={Boolean(notifications.inAppEnabled)}
                  onChange={handleToggle("inAppEnabled")}
                  inputProps={{ "aria-label": "Enable in-app notifications" }}
                />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography variant="body2" color="text.secondary">
                  Email enabled
                </Typography>
                <Switch
                  checked={Boolean(notifications.emailEnabled)}
                  onChange={handleToggle("emailEnabled")}
                  inputProps={{ "aria-label": "Enable email notifications" }}
                />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography variant="body2" color="text.secondary">
                  Browser enabled
                </Typography>
                <Switch
                  checked={Boolean(notifications.browserEnabled)}
                  onChange={handleToggle("browserEnabled")}
                  inputProps={{ "aria-label": "Enable browser notifications" }}
                  disabled
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Browser notifications coming soon.
              </Typography>
            </Grid>
          </Grid>
        </Stack>

        <Divider />

        <Stack spacing={1}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Event preferences
          </Typography>

            <Grid container spacing={1}>
            <Grid size={{ xs: 5 }} />
            <Grid size={{ xs: 3 }}>
              <Typography variant="caption" color="text.secondary">
                Email
              </Typography>
            </Grid>
            <Grid size={{ xs: 4 }}>
              <Typography variant="caption" color="text.secondary">
                In-app
              </Typography>
            </Grid>

            {PREFERENCE_NOTIFICATION_EVENT_KEYS.map((eventKey) => (
              <Grid
                key={eventKey}
                size={{ xs: 12 }}
              >
                <Grid container spacing={1} alignItems="center">
                  <Grid size={{ xs: 5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {eventKey}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 3 }}>
                    <Switch
                      checked={Boolean(notifications.emailEvents?.[eventKey])}
                      onChange={handleEventToggle("emailEvents", eventKey)}
                      inputProps={{ "aria-label": `Email ${eventKey} notifications` }}
                      disabled={!notifications.emailEnabled}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Switch
                      checked={Boolean(notifications.inAppEvents?.[eventKey])}
                      onChange={handleEventToggle("inAppEvents", eventKey)}
                      inputProps={{ "aria-label": `In-app ${eventKey} notifications` }}
                      disabled={!notifications.inAppEnabled}
                    />
                  </Grid>
                </Grid>
              </Grid>
            ))}
          </Grid>
        </Stack>

        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button
            variant="outlined"
            onClick={() => setDraftNotifications(null)}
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

NotificationSettingsForm.propTypes = {
  user: PropTypes.object,
};

NotificationSettingsForm.defaultProps = {
  user: null,
};

export default memo(NotificationSettingsForm);
