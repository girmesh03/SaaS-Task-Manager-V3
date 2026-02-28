/**
 * @file Profile settings form (personal info, avatar placeholder, skills).
 */

import { memo, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import WorkOutlineOutlinedIcon from "@mui/icons-material/WorkOutlineOutlined";
import { toast } from "react-toastify";
import { useUpdateUserMutation } from "../../../services/api";
import { patchCurrentUser } from "../../../redux/features";
import { MuiTextField } from "../../reusable";
import { buildSkillPayload, normalizeSkillLabels } from "../../../utils/helpers";

/**
 * Profile settings form component.
 *
 * @component
 * @param {{
 *   user: Record<string, unknown> | null;
 * }} props - Component props.
 * @returns {JSX.Element} Rendered profile settings form.
 * @throws {never} Component rendering does not throw; async submit may reject with API errors.
 */
const ProfileSettingsForm = ({ user }) => {
  const dispatch = useDispatch();

  const [updateUser, updateState] = useUpdateUserMutation();
  const isSaving = Boolean(updateState.isLoading);

  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState(() => normalizeSkillLabels(user?.raw?.skills));

  const defaultValues = useMemo(
    () => ({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      position: user?.raw?.position || "",
    }),
    [user],
  );

  const form = useForm({ defaultValues });

  const handleAddSkill = () => {
    const value = String(skillInput || "").trim();
    if (!value) {
      return;
    }

    setSkills((current) =>
      current.some((entry) => entry.toLowerCase() === value.toLowerCase())
        ? current
        : [...current, value],
    );
    setSkillInput("");
  };

  const handleRemoveSkill = (value) => {
    setSkills((current) => current.filter((entry) => entry !== value));
  };

  const onSubmit = async (values) => {
    if (!user?.id) {
      toast.error("Missing user context.");
      return;
    }

    try {
      const response = await updateUser({
        userId: user.id,
        body: {
          firstName: values.firstName,
          lastName: values.lastName,
          position: values.position,
          skills: buildSkillPayload(skills),
        },
      }).unwrap();

      const updated = response?.data?.user;
      if (updated) {
        dispatch(patchCurrentUser(updated));
      }
      toast.success("Profile updated");
    } catch (error) {
      const message =
        error?.data?.message || error?.message || "Failed to update profile.";
      toast.error(message);
    }
  };

  const avatarLabel = String(user?.fullName || user?.email || "U")
    .trim()
    .slice(0, 1)
    .toUpperCase();

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Stack spacing={2}>
        <Stack spacing={0.25}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Profile
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Update your personal information and skills.
          </Typography>
        </Stack>

        <Divider />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack spacing={1.5} alignItems="center">
              <Avatar
                src={user?.avatarUrl || undefined}
                alt={user?.fullName || "User"}
                sx={{ width: 88, height: 88 }}
              >
                {avatarLabel}
              </Avatar>
              <Stack spacing={0.25} alignItems="center">
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                  {user?.fullName || "User"}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {user?.email || ""}
                </Typography>
              </Stack>

              <Button variant="outlined" size="small" disabled>
                Change picture (coming soon)
              </Button>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 8 }}>
            <Stack spacing={2}>
              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Personal information
                </Typography>
                <Grid container spacing={1.25}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <MuiTextField
                      placeholder="First name"
                      startAdornment={<BadgeOutlinedIcon fontSize="small" />}
                      {...form.register("firstName", {
                        required: "First name is required",
                      })}
                      error={form.formState.errors.firstName}
                      reserveHelperTextSpace={false}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <MuiTextField
                      placeholder="Last name"
                      startAdornment={<BadgeOutlinedIcon fontSize="small" />}
                      {...form.register("lastName", {
                        required: "Last name is required",
                      })}
                      error={form.formState.errors.lastName}
                      reserveHelperTextSpace={false}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <MuiTextField
                      placeholder="Position / Job Title"
                      startAdornment={<WorkOutlineOutlinedIcon fontSize="small" />}
                      {...form.register("position", {
                        required: "Position is required",
                      })}
                      error={form.formState.errors.position}
                      reserveHelperTextSpace={false}
                    />
                  </Grid>
                </Grid>
              </Stack>

              <Divider />

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Skills & Expertise
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {skills.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      No skills added yet.
                    </Typography>
                  ) : (
                    skills.map((skill) => (
                      <Button
                        key={skill}
                        size="small"
                        variant="outlined"
                        onClick={() => handleRemoveSkill(skill)}
                        sx={{ textTransform: "none" }}
                      >
                        {skill} ×
                      </Button>
                    ))
                  )}
                </Stack>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <MuiTextField
                    placeholder="Add a new skill..."
                    value={skillInput}
                    onChange={(event) => setSkillInput(event.target.value)}
                    startAdornment={<GroupsOutlinedIcon fontSize="small" />}
                    reserveHelperTextSpace={false}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter") {
                        return;
                      }
                      event.preventDefault();
                      handleAddSkill();
                    }}
                    fullWidth
                  />
                  <Button
                    variant="contained"
                    onClick={handleAddSkill}
                    disabled={!String(skillInput || "").trim()}
                    sx={{ minWidth: 120 }}
                  >
                    Add
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </Grid>
        </Grid>

        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button
            variant="outlined"
            onClick={() => {
              form.reset(defaultValues);
              setSkills(normalizeSkillLabels(user?.raw?.skills));
              setSkillInput("");
            }}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={form.handleSubmit(onSubmit)}
            disabled={isSaving}
          >
            Save Changes
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};

ProfileSettingsForm.propTypes = {
  user: PropTypes.object,
};

ProfileSettingsForm.defaultProps = {
  user: null,
};

export default memo(ProfileSettingsForm);
