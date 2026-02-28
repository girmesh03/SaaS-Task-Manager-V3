import { memo, useCallback, useMemo, useState } from "react";
import PropTypes from "prop-types";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Pagination from "@mui/material/Pagination";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import ClearOutlinedIcon from "@mui/icons-material/ClearOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import FilterListIcon from "@mui/icons-material/FilterList";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import {
  ColumnsPanelTrigger,
  ExportCsv,
  ExportPrint,
  FilterPanelTrigger,
  QuickFilter,
  QuickFilterClear,
  QuickFilterControl,
  QuickFilterTrigger,
  Toolbar,
  ToolbarButton,
} from "@mui/x-data-grid";
import MuiDialog from "./MuiDialog";

/**
 * DataGrid toolbar slot component using MUI X v8 toolbar primitives.
 *
 * @param {Record<string, unknown>} props - Toolbar slot props.
 * @returns {JSX.Element} Toolbar slot component.
 * @throws {never} This component does not throw.
 */
const MuiDataGridToolbar = ({
  onFilterClick,
  filterLabel = "Filter",
  columnsLabel = "Columns",
  exportCsvLabel = "Export CSV",
  exportPdfLabel = "Export PDF",
  printLabel = "Print",
  departmentFilterEnabled = false,
  departmentFilterValue = "",
  departmentFilterOptions = [],
  onDepartmentFilterChange,
  departmentFilterLoading = false,
  departmentFilterPage = 1,
  departmentFilterTotalPages = 1,
  onDepartmentFilterPageChange,
  onDepartmentFilterOpen,
  selectedRowCount = 0,
  exportRowCount = 0,
  csvExportOptions,
  printExportOptions,
  onExportPdf,
  startActions,
  endActions,
  showQuickFilter = false,
  quickFilterPlaceholder = "Filter rows",
}) => {
  const isBelow768 = useMediaQuery("(max-width:767.95px)");
  const hasRowsToExport = Number(exportRowCount || 0) > 0;
  const exportScopeLabel = useMemo(() => {
    const selected = Number(selectedRowCount || 0);
    if (selected > 0) {
      return `${selected} selected`;
    }

    const total = Number(exportRowCount || 0);
    return total > 0 ? `${total} rows` : "";
  }, [exportRowCount, selectedRowCount]);

  const exportCsvTooltip = useMemo(() => {
    if (!hasRowsToExport || !exportScopeLabel) {
      return exportCsvLabel;
    }
    return `${exportCsvLabel} (${exportScopeLabel})`;
  }, [exportCsvLabel, exportScopeLabel, hasRowsToExport]);

  const exportPrintTooltip = useMemo(() => {
    if (!hasRowsToExport || !exportScopeLabel) {
      return printLabel;
    }
    return `${printLabel} (${exportScopeLabel})`;
  }, [exportScopeLabel, hasRowsToExport, printLabel]);

  const exportPdfTooltip = useMemo(() => {
    if (!hasRowsToExport || !exportScopeLabel) {
      return exportPdfLabel;
    }
    return `${exportPdfLabel} (${exportScopeLabel})`;
  }, [exportPdfLabel, exportScopeLabel, hasRowsToExport]);
  const [departmentDialogOpen, setDepartmentDialogOpen] = useState(false);
  const [departmentSearch, setDepartmentSearch] = useState("");

  const openDepartmentDialog = useCallback(() => {
    onDepartmentFilterOpen?.();
    setDepartmentDialogOpen(true);
  }, [onDepartmentFilterOpen]);

  const closeDepartmentDialog = useCallback(() => {
    setDepartmentSearch("");
    setDepartmentDialogOpen(false);
  }, []);

  const selectedDepartmentLabel = useMemo(() => {
    if (!departmentFilterValue) {
      return "Select department";
    }

    const option = (departmentFilterOptions || []).find(
      (entry) => String(entry.value) === String(departmentFilterValue)
    );
    return option?.name || option?.label || "Select department";
  }, [departmentFilterOptions, departmentFilterValue]);

  const filteredDepartmentOptions = useMemo(() => {
    const query = String(departmentSearch || "").trim().toLowerCase();
    const options = Array.isArray(departmentFilterOptions)
      ? departmentFilterOptions
      : [];

    if (!query) {
      return options;
    }

    return options.filter((option) => {
      const label = String(option?.name || option?.label || "")
        .trim()
        .toLowerCase();
      return label.includes(query);
    });
  }, [departmentFilterOptions, departmentSearch]);

  return (
    <Toolbar>
      <Box
        sx={{
          display: "flex",
          width: "100%",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 1,
          flexWrap: "wrap",
          py: 0.5,
        }}
      >
        {startActions}

        {departmentFilterEnabled ? (
          <Button
            size="small"
            variant="outlined"
            onClick={openDepartmentDialog}
            sx={{
              minWidth: "auto",
              px: 1.25,
              maxWidth: { xs: 180, sm: 260 },
            }}
          >
            {selectedDepartmentLabel}
          </Button>
        ) : null}

        <MuiDialog
          open={departmentDialogOpen}
          onClose={closeDepartmentDialog}
          title="Select department"
          maxWidth="xs"
          fullWidth
          fullScreen={isBelow768}
        >
          <Stack spacing={1.25}>
            <TextField
              value={departmentSearch}
              onChange={(event) => setDepartmentSearch(event.target.value)}
              placeholder="Search departments..."
              size="small"
              fullWidth
              autoFocus
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />

            <Divider />

            {departmentFilterLoading ? (
              <Typography variant="body2" color="text.secondary">
                Loading departments...
              </Typography>
            ) : (
              <List dense disablePadding sx={{ maxHeight: 320, overflowY: "auto" }}>
                <ListItemButton
                  selected={!departmentFilterValue}
                  onClick={() => {
                    onDepartmentFilterChange?.("");
                    closeDepartmentDialog();
                  }}
                >
                  <ListItemText
                    primary="All departments"
                    secondary="Clear department filter"
                    primaryTypographyProps={{ variant: "body2", fontWeight: 600 }}
                    secondaryTypographyProps={{
                      variant: "caption",
                      noWrap: true,
                      color: "text.secondary",
                    }}
                  />
                </ListItemButton>

                {filteredDepartmentOptions.length ? (
                  filteredDepartmentOptions.map((option) => (
                    <ListItemButton
                      key={option.value}
                      selected={String(option.value) === String(departmentFilterValue)}
                      onClick={() => {
                        onDepartmentFilterChange?.(option.value);
                        closeDepartmentDialog();
                      }}
                    >
                      <ListItemText
                        primary={option.name || option.label || "Department"}
                        primaryTypographyProps={{ variant: "body2" }}
                      />
                    </ListItemButton>
                  ))
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ p: 1.5 }}>
                    No departments found.
                  </Typography>
                )}
              </List>
            )}

            {departmentFilterTotalPages > 1 ? (
              <Stack direction="row" justifyContent="center">
                <Pagination
                  size="small"
                  page={departmentFilterPage}
                  count={departmentFilterTotalPages}
                  onChange={(_event, value) => onDepartmentFilterPageChange?.(value)}
                />
              </Stack>
            ) : null}
          </Stack>
        </MuiDialog>

        {showQuickFilter ? (
          <QuickFilter debounceMs={250}>
            <QuickFilterTrigger
              render={(triggerProps) => (
                <Tooltip title="Quick Filter">
                  <ToolbarButton
                    {...triggerProps}
                    aria-label="Quick Filter"
                    render={(buttonProps) => (
                      <IconButton {...buttonProps} size="small">
                        <SearchOutlinedIcon fontSize="small" />
                      </IconButton>
                    )}
                  />
                </Tooltip>
              )}
            />
            <QuickFilterControl
              render={(controlProps) => (
                <TextField
                  {...controlProps}
                  size="small"
                  placeholder={quickFilterPlaceholder}
                  sx={{ width: { xs: 170, sm: 220 } }}
                />
              )}
            />
            <QuickFilterClear
              render={(clearProps) => (
                <Tooltip title="Clear quick filter">
                  <ToolbarButton
                    {...clearProps}
                    aria-label="Clear quick filter"
                    render={(buttonProps) => (
                      <IconButton {...buttonProps} size="small">
                        <ClearOutlinedIcon fontSize="small" />
                      </IconButton>
                    )}
                  />
                </Tooltip>
              )}
            />
          </QuickFilter>
        ) : null}

        <FilterPanelTrigger
          onClick={onFilterClick}
          render={(triggerProps) => (
            <Tooltip title={filterLabel}>
              <ToolbarButton
                {...triggerProps}
                aria-label={filterLabel}
                render={(buttonProps) => (
                  <IconButton {...buttonProps} size="small">
                    <FilterListIcon fontSize="small" />
                  </IconButton>
                )}
              />
            </Tooltip>
          )}
        />

        <ColumnsPanelTrigger
          render={(triggerProps) => (
            <Tooltip title={columnsLabel}>
              <ToolbarButton
                {...triggerProps}
                aria-label={columnsLabel}
                render={(buttonProps) => (
                  <IconButton {...buttonProps} size="small">
                    <ViewColumnIcon fontSize="small" />
                  </IconButton>
                )}
              />
            </Tooltip>
          )}
        />

        <ExportCsv
          options={csvExportOptions}
          disabled={!hasRowsToExport}
          render={(triggerProps) => (
            <Tooltip title={exportCsvTooltip}>
              <span>
                <ToolbarButton
                  {...triggerProps}
                  aria-label={exportCsvTooltip}
                  disabled={!hasRowsToExport}
                  render={(buttonProps) => (
                    <IconButton
                      {...buttonProps}
                      size="small"
                      disabled={!hasRowsToExport}
                    >
                      <DownloadOutlinedIcon fontSize="small" />
                    </IconButton>
                  )}
                />
              </span>
            </Tooltip>
          )}
        />

        <ExportPrint
          options={printExportOptions}
          disabled={!hasRowsToExport}
          render={(triggerProps) => (
            <Tooltip title={exportPrintTooltip}>
              <span>
                <ToolbarButton
                  {...triggerProps}
                  aria-label={exportPrintTooltip}
                  disabled={!hasRowsToExport}
                  render={(buttonProps) => (
                    <IconButton
                      {...buttonProps}
                      size="small"
                      disabled={!hasRowsToExport}
                    >
                      <PrintOutlinedIcon fontSize="small" />
                    </IconButton>
                  )}
                />
              </span>
            </Tooltip>
          )}
        />

        <Tooltip title={exportPdfTooltip}>
          <span>
            <ToolbarButton
              aria-label={exportPdfTooltip}
              disabled={!hasRowsToExport || !onExportPdf}
              onClick={() => onExportPdf?.()}
              render={(buttonProps) => (
                <IconButton
                  {...buttonProps}
                  size="small"
                  disabled={!hasRowsToExport || !onExportPdf}
                >
                  <PictureAsPdfOutlinedIcon fontSize="small" />
                </IconButton>
              )}
            />
          </span>
        </Tooltip>

        {endActions}
      </Box>
    </Toolbar>
  );
};

MuiDataGridToolbar.propTypes = {
  onFilterClick: PropTypes.func,
  filterLabel: PropTypes.string,
  columnsLabel: PropTypes.string,
  exportCsvLabel: PropTypes.string,
  exportPdfLabel: PropTypes.string,
  printLabel: PropTypes.string,
  departmentFilterEnabled: PropTypes.bool,
  departmentFilterValue: PropTypes.string,
  departmentFilterOptions: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string,
      name: PropTypes.string,
      value: PropTypes.string.isRequired,
    })
  ),
  onDepartmentFilterChange: PropTypes.func,
  departmentFilterLoading: PropTypes.bool,
  departmentFilterPage: PropTypes.number,
  departmentFilterTotalPages: PropTypes.number,
  onDepartmentFilterPageChange: PropTypes.func,
  onDepartmentFilterOpen: PropTypes.func,
  selectedRowCount: PropTypes.number,
  exportRowCount: PropTypes.number,
  csvExportOptions: PropTypes.object,
  printExportOptions: PropTypes.object,
  onExportPdf: PropTypes.func,
  startActions: PropTypes.node,
  endActions: PropTypes.node,
  showQuickFilter: PropTypes.bool,
  quickFilterPlaceholder: PropTypes.string,
};

export default memo(MuiDataGridToolbar);
