/**
 * @file Account settings form (email/phone + password change).
 */

import { memo, useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import { toast } from "react-toastify";
import { useChangePasswordMutation, useUpdateUserMutation } from "../../../services/api";
import { clearCredentials, patchCurrentUser } from "../../../redux/features";
import useAuth from "../../../hooks/useAuth";
import { MuiTextField } from "../../reusable";

/**
 * Account settings form component.
 *
 * @component
 * @param {{
 *   user: Record<string, unknown> | null;
 * }} props - Component props.
 * @returns {JSX.Element} Rendered account settings form.
 * @throws {never} Component rendering does not throw.
 */
const AccountSettingsForm = ({ user }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [updateUser, updateState] = useUpdateUserMutation();
  const [changePassword, passwordState] = useChangePasswordMutation();

  const isSavingContact = Boolean(updateState.isLoading);
  const isChangingPassword = Boolean(passwordState.isLoading);

  const contactDefaults = useMemo(
    () => ({
      email: user?.email || "",
      phone: user?.raw?.phone || "",
    }),
    [user],
  );

  const contactForm = useForm({ defaultValues: contactDefaults });
  const passwordForm = useForm({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    contactForm.reset(contactDefaults);
  }, [contactDefaults, contactForm]);

  const handleSaveContact = async (values) => {
    if (!user?.id) {
      toast.error("Missing user context.");
      return;
    }

    try {
      const response = await updateUser({
        userId: user.id,
        body: {
          email: values.email,
          phone: values.phone || undefined,
        },
      }).unwrap();

      const updated = response?.data?.user;
      if (updated) {
        dispatch(patchCurrentUser(updated));
      }
      toast.success("Account details updated");
    } catch (error) {
      const message =
        error?.data?.message || error?.message || "Failed to update account details.";
      toast.error(message);
    }
  };

  const handleChangePassword = async (values) => {
    if (!values.currentPassword || !values.newPassword) {
      return;
    }

    if (values.newPassword !== values.confirmPassword) {
      toast.error("New password confirmation does not match.");
      return;
    }

    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();

      toast.success("Password changed. Please sign in again.");

      // Backend clears cookies on password change; force local logout for deterministic UX.
      await logout();
      dispatch(clearCredentials());
      navigate("/login", { replace: true });
    } catch (error) {
      const message =
        error?.data?.message || error?.message || "Failed to change password.";
      toast.error(message);
    } finally {
      passwordForm.reset({ currentPassword: "", newPassword: "", confirmPassword: "" });
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Stack spacing={2}>
        <Stack spacing={0.25}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Account
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Update login/contact details and change your password.
          </Typography>
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Contact details
          </Typography>
          <Grid container spacing={1.25}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <MuiTextField
                type="email"
                placeholder="Email address"
                startAdornment={<EmailOutlinedIcon fontSize="small" />}
                {...contactForm.register("email", { required: "Email is required" })}
                error={contactForm.formState.errors.email}
                reserveHelperTextSpace={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <MuiTextField
                placeholder="Phone number"
                startAdornment={<PhoneOutlinedIcon fontSize="small" />}
                {...contactForm.register("phone")}
                error={contactForm.formState.errors.phone}
                reserveHelperTextSpace={false}
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={() => contactForm.reset(contactDefaults)}
              disabled={isSavingContact}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={contactForm.handleSubmit(handleSaveContact)}
              disabled={isSavingContact}
            >
              Save Changes
            </Button>
          </Stack>
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Change password
          </Typography>
          <Grid container spacing={1.25}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <MuiTextField
                type="password"
                placeholder="Current password"
                startAdornment={<LockOutlinedIcon fontSize="small" />}
                {...passwordForm.register("currentPassword", {
                  required: "Current password is required",
                })}
                error={passwordForm.formState.errors.currentPassword}
                reserveHelperTextSpace={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <MuiTextField
                type="password"
                placeholder="New password"
                startAdornment={<LockOutlinedIcon fontSize="small" />}
                {...passwordForm.register("newPassword", {
                  required: "New password is required",
                })}
                error={passwordForm.formState.errors.newPassword}
                reserveHelperTextSpace={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <MuiTextField
                type="password"
                placeholder="Confirm new password"
                startAdornment={<LockOutlinedIcon fontSize="small" />}
                {...passwordForm.register("confirmPassword", {
                  required: "Please confirm your new password",
                })}
                error={passwordForm.formState.errors.confirmPassword}
                reserveHelperTextSpace={false}
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={() =>
                passwordForm.reset({ currentPassword: "", newPassword: "", confirmPassword: "" })
              }
              disabled={isChangingPassword}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={passwordForm.handleSubmit(handleChangePassword)}
              disabled={isChangingPassword}
            >
              Update Password
            </Button>
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  );
};

AccountSettingsForm.propTypes = {
  user: PropTypes.object,
};

AccountSettingsForm.defaultProps = {
  user: null,
};

export default memo(AccountSettingsForm);
