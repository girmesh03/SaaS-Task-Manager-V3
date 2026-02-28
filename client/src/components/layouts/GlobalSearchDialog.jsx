/**
 * @file Global search dialog for dashboard app bar.
 */

import { memo, useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ClearOutlinedIcon from "@mui/icons-material/ClearOutlined";
import ExpandMoreOutlinedIcon from "@mui/icons-material/ExpandMoreOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import MuiDialog from "../reusable/MuiDialog";
import MuiTextField from "../reusable/MuiTextField";
import { useDebounce } from "../../hooks";
import { useGetDashboardSearchQuery } from "../../services/api";

const normalizeQuery = (value) => String(value ?? "").trim();

const resolveSearchRoute = (item) => {
  const routeHint = item?.routeHint ? String(item.routeHint) : "";
  if (routeHint) {
    return routeHint;
  }

  const entityModel = String(item?.entityModel || "");
  const entityId = String(item?.entityId || "");

  if (entityModel === "Department" && entityId) {
    return `/dashboard/departments/${entityId}`;
  }

  if (entityModel === "User" && entityId) {
    return `/dashboard/users/${entityId}`;
  }

  if (entityModel === "Task" && entityId) {
    return `/dashboard/tasks/${entityId}`;
  }

  if (entityModel === "Material" && entityId) {
    return `/dashboard/materials/${entityId}`;
  }

  if (entityModel === "Vendor" && entityId) {
    return `/dashboard/vendors/${entityId}`;
  }

  return "";
};

/**
 * Memoized accordion results list so the UI does not re-render while typing.
 *
 * @component
 * @param {{
 *   groups: Array<{ key: string; label: string; items: Array<{
 *     id: string;
 *     primary: string;
 *     secondary: string;
 *     entityModel: string;
 *     entityId: string;
 *     isDeleted: boolean;
 *     routeHint?: string | null;
 *   }> }>;
 *   empty: boolean;
 *   onSelect: (item: Record<string, unknown>) => void;
 * }} props - Component props.
 * @returns {JSX.Element} Rendered results area.
 * @throws {never} This component does not throw.
 */
const SearchResults = memo(({ groups, empty, onSelect }) => {
  if (empty) {
    return (
      <Typography variant="body2" color="text.secondary">
        No results found.
      </Typography>
    );
  }

  return (
    <Stack spacing={1}>
      {groups.map((group) => (
        <Accordion key={group.key} disableGutters defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMoreOutlinedIcon />}>
            <Typography variant="subtitle2">{group.label}</Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ pt: 0 }}>
            <List dense disablePadding>
              {group.items.map((item) => (
                <ListItemButton
                  key={item.id}
                  onClick={() => onSelect(item)}
                  sx={{
                    px: 1,
                    borderRadius: 1,
                    overflowX: "hidden",
                    alignItems: "flex-start",
                  }}
                >
                  <ListItemText
                    primary={item.primary}
                    secondary={
                      item.secondary
                        ? `${item.secondary}${item.isDeleted ? " • Deleted" : ""}`
                        : item.isDeleted
                          ? "Deleted"
                          : ""
                    }
                    primaryTypographyProps={{ variant: "body2", noWrap: true }}
                    secondaryTypographyProps={{
                      variant: "caption",
                      color: "text.secondary",
                      noWrap: true,
                    }}
                  />
                </ListItemButton>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>
      ))}
    </Stack>
  );
});

SearchResults.displayName = "SearchResults";

/**
 * Global search dialog component (backend-driven, grouped for MUI Accordion).
 *
 * @component
 * @param {{
 *   open: boolean;
 *   onClose: () => void;
 * }} props - Component props.
 * @returns {JSX.Element} Dialog element.
 * @throws {never} This component does not throw.
 */
const GlobalSearchDialog = ({ open, onClose }) => {
  const navigate = useNavigate();
  const isBelow768 = useMediaQuery("(max-width:767.95px)");
  const [inputValue, setInputValue] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const debouncedValue = useDebounce(inputValue, 250);
  const normalizedInput = useMemo(() => normalizeQuery(inputValue), [inputValue]);
  const debouncedQuery = useMemo(() => normalizeQuery(debouncedValue), [debouncedValue]);
  const query = open && normalizedInput ? submittedQuery || debouncedQuery : "";

  const shouldFetch = Boolean(query);
  const { data: searchResponse, isFetching } = useGetDashboardSearchQuery(
    { q: query, limit: 5 },
    { skip: !shouldFetch }
  );

  const groups = useMemo(() => {
    const payload = searchResponse?.data?.groups;
    return Array.isArray(payload) ? payload : [];
  }, [searchResponse?.data?.groups]);

  const handleClear = useCallback(() => {
    setInputValue("");
    setSubmittedQuery("");
  }, []);

  const handleSelect = useCallback(
    (item) => {
      const path = resolveSearchRoute(item);
      if (!path) {
        return;
      }

      navigate(path, { state: { fromGlobalSearch: true } });
      setInputValue("");
      setSubmittedQuery("");
      onClose?.();
    },
    [navigate, onClose],
  );

  const handleCommit = useCallback(() => {
    const next = normalizedInput;
    if (!next) {
      return;
    }
    setSubmittedQuery(next);
  }, [normalizedInput]);

  const handleClose = useCallback(() => {
    handleClear();
    onClose?.();
  }, [handleClear, onClose]);

  const handleCommitKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && normalizeQuery(inputValue)) {
        event.preventDefault();
        handleCommit();
      }
    },
    [handleCommit, inputValue],
  );

  const showEmptyState = shouldFetch && !isFetching && groups.length === 0;

  return (
    <MuiDialog
      open={open}
      onClose={handleClose}
      title={null}
      maxWidth={isBelow768 ? "xl" : "md"}
      fullWidth
      fullScreen={isBelow768}
      showCloseButton={false}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          height: isBelow768 ? "100vh" : 520,
          maxHeight: isBelow768 ? "100vh" : 520,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1} sx={{ pb: 1 }}>
          <IconButton aria-label="Close search" onClick={handleClose}>
            <ArrowBackOutlinedIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Search
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <MuiTextField
            value={inputValue}
            onChange={(event) => {
              setInputValue(event.target.value);
              if (submittedQuery) {
                setSubmittedQuery("");
              }
            }}
            placeholder="Search departments, users, tasks, materials, and vendors..."
            autoFocus
            fullWidth
            size="small"
            reserveHelperTextSpace={false}
            startAdornment={<SearchOutlinedIcon fontSize="small" color="action" />}
            endAdornment={
              <Stack direction="row" spacing={0.5} alignItems="center">
                {isFetching ? <CircularProgress size={18} /> : null}
                {inputValue ? (
                  <IconButton
                    size="small"
                    aria-label="Clear search"
                    onClick={handleClear}
                    edge="end"
                  >
                    <ClearOutlinedIcon fontSize="small" />
                  </IconButton>
                ) : null}
              </Stack>
            }
            onKeyDown={handleCommitKeyDown}
          />

          <IconButton
            aria-label="Search"
            onClick={handleCommit}
            disabled={!normalizedInput}
          >
            <SearchOutlinedIcon />
          </IconButton>
        </Stack>

        <Divider sx={{ my: 1.5 }} />

        <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", pr: 0.5 }}>
          {!shouldFetch ? (
            <Typography variant="body2" color="text.secondary">
              Type to search.
            </Typography>
          ) : (
            <SearchResults
              groups={groups}
              empty={showEmptyState}
              onSelect={handleSelect}
            />
          )}
        </Box>
      </Box>
    </MuiDialog>
  );
};

export default memo(GlobalSearchDialog);
