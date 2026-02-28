/**
 * @file Self-service user settings page (profile/account/preferences).
 */

import { useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { MuiEmptyState } from "../../components/reusable";
import { useAuth } from "../../hooks";
import UserSettingsTabs from "../../components/user/settings/UserSettingsTabs";
import ProfileSettingsForm from "../../components/user/settings/ProfileSettingsForm";
import AccountSettingsForm from "../../components/user/settings/AccountSettingsForm";
import NotificationSettingsForm from "../../components/user/settings/NotificationSettingsForm";
import AppearanceSettingsForm from "../../components/user/settings/AppearanceSettingsForm";

const clampTabIndex = (value) => {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (Number.isNaN(parsed)) {
    return 0;
  }

  return Math.min(Math.max(parsed, 0), 3);
};

/**
 * User settings route page (self-only).
 *
 * Route: `/dashboard/users/:userId/settings/:tabNumber`
 *
 * @returns {JSX.Element} User settings page.
 * @throws {never} Component rendering does not throw.
 */
const UserSettingsPage = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { user, userId: authUserId } = useAuth();

  const routeUserId = String(params.userId || "");
  const tabIndex = useMemo(() => clampTabIndex(params.tabNumber), [params.tabNumber]);

  const isSelf = Boolean(authUserId && routeUserId && String(authUserId) === routeUserId);

  useEffect(() => {
    if (!isSelf || !authUserId) {
      return;
    }

    const normalized = String(tabIndex);
    if (String(params.tabNumber || "") !== normalized) {
      navigate(`/dashboard/users/${authUserId}/settings/${normalized}`, {
        replace: true,
      });
    }
  }, [authUserId, isSelf, navigate, params.tabNumber, tabIndex]);

  if (!isSelf) {
    return (
      <MuiEmptyState
        message="Access denied"
        secondaryMessage="You can only manage your own settings."
      />
    );
  }

  return (
    <Stack spacing={2}>
      <Stack spacing={0.25}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>
          Settings
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your account settings and preferences.
        </Typography>
      </Stack>

      <UserSettingsTabs
        value={tabIndex}
        onChange={(nextIndex) => {
          navigate(`/dashboard/users/${routeUserId}/settings/${nextIndex}`);
        }}
      />

      {tabIndex === 0 ? <ProfileSettingsForm user={user} /> : null}
      {tabIndex === 1 ? <AccountSettingsForm user={user} /> : null}
      {tabIndex === 2 ? <NotificationSettingsForm user={user} /> : null}
      {tabIndex === 3 ? <AppearanceSettingsForm user={user} /> : null}
    </Stack>
  );
};

export default UserSettingsPage;

