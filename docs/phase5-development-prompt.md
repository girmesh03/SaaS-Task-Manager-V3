# Phase 5 Development Prompt: Materials and Vendors Vertical Slice (Backend -> Frontend)

## Role
You are a senior full-stack software engineer specializing in enterprise-grade MERN stack applications, multi-tenant SaaS architecture, real-time collaboration systems, and strict code quality standards.

## Objective
Implement Phase 5 (Materials + Vendors vertical slice) to production-grade quality across `backend/*` and `client/*`, fully aligned with the existing Phases 1-4 baseline and the Phase 5 requirements in the Kiro specs.

Phase 5 delivers:
- Full Materials CRUD + inventory restock + usage history (department-scoped).
- Full Vendors CRUD + performance metrics + "Contact vendor" email flow (organization-scoped).
- Complete UI parity for Materials/Vendors list + detail pages per `docs/ui/*`.
- Integration with the existing task workflows (active-only vendor/material selectors, delete-conflict guidance, consistent chips).

## Sources Of Truth (Read-Only)
You MUST treat the following as the product source of truth and follow them exactly:
- `.kiro/specs/multi-tenant-task-manager/tasks.md` (Phase 5 section)
- `.kiro/specs/multi-tenant-task-manager/requirements.md` (Req 12, 13, 22, 23, 38, 39 + CAN rules)
- `.kiro/specs/multi-tenant-task-manager/design.md` (Material/Vendor schemas + endpoints + multi-tenant scope rules)
- `docs/product-requirements-document-new.md`
- `docs/ui/*` (UI parity references)
- `.kiro/steering/*` (especially `.kiro/steering/task-execution-protocol.md`)
- `docs/phase1-3-compliance-report.md` (Phase 1-3 corrections to preserve)
- `docs/phase1-4-production-hardening-report.md` (Phase 1-4 baseline + overrides to preserve)

## Non-Negotiables (Do Not Violate)
### Process
- Follow the mandatory 7-step workflow in `.kiro/steering/task-execution-protocol.md` for each Phase 5 task.
- Do not do Post-Git actions (Step 7) without explicit user approval.

### Compatibility / No Regressions
- Preserve all Phase 1-3 corrections documented in `docs/phase1-3-compliance-report.md` unless Phase 4 overrides explicitly superseded them.
- Preserve the Phase 1-4 baseline documented in `docs/phase1-4-production-hardening-report.md`, including:
  - Organization switching removal end-to-end (do not reintroduce an org switcher UI or cross-org "context switch" flows).
  - DashboardLayout UX completion (global search, notifications menu, user menu, FAB/bottom nav rules).
  - Preference schema currently used by the codebase:
    - `preferences.notifications.{browserEnabled,emailEnabled,inAppEnabled,emailEvents,inAppEvents}`
    - `preferences.appearance.{themeMode,language,dateFormat,timeFormat,timezone}`
- Keep the canonical constants contract stable (`backend/utils/constants.js` and `client/src/utils/constants.js`).

### Data + Tenancy Rules
- Strict multi-tenant isolation:
  - Organization-scoped resources (Vendors): only within `req.user.organization` unless the actor is a platform SuperAdmin and the endpoint explicitly supports cross-org queries.
  - Department-scoped resources (Materials): only within `req.user.organization` + `req.user.department` unless the actor is a platform SuperAdmin and the endpoint explicitly supports cross-department queries.
- Use `.withDeleted()` when checking associations before deletion (CAN-015).
- Soft delete/restore must preserve `includeDeleted` semantics across all list/detail endpoints.

### Feature Rules
- CAN-021: Materials MUST NOT support attachments.
  - Do not add Material to attachment parentModel allowlists.
  - Material details UI must not show an attachments section.
- Deletion constraints (CAN-015):
  - Materials: block delete if associated with RoutineTask materials or TaskActivity materials (including soft-deleted parents); return 409 with "set status=INACTIVE" guidance.
  - Vendors: block delete if associated with ProjectTasks (including soft-deleted parents); return 409 with "set status=INACTIVE" guidance.
- Inventory atomicity (CAN-019):
  - Material decrement/increment must be atomic and transactional; prevent negative stock.

### Code Quality
- All new/changed exported backend functions must have strict, TypeScript-compatible JSDoc.
- All new/changed React components/hooks must have strict JSDoc with TS-compatible types.
- Use transactions for all write operations; propagate sessions through nested helpers/services.
- Prefer refactoring shared helpers/constants into canonical utilities instead of duplicating logic.
- Keep errors user-friendly and consistent with existing error formats.

## Completed Baseline (Phases 1-4) You Must Build On
Phase 5 must integrate cleanly with what already exists:
- Backend:
  - Soft-delete plugin and `.withDeleted()` patterns are in place.
  - `withMongoTransaction(...)` exists in `backend/utils/helpers.js` and is used by transactional controllers.
  - Global search exists: `GET /api/dashboard/search` and already includes Materials/Vendors groups.
  - Notifications endpoints + realtime delivery exist and must not regress.
  - Email service exists (`backend/services/emailService.js`) and includes `sendVendorContactEmail(...)` scaffold.
- Client:
  - Dashboard shell is implemented under `client/src/components/layouts/*` (no org switcher UI).
  - RTK Query endpoints already exist for Materials/Vendors in `client/src/services/api.js`.
  - Reusable components exist under `client/src/components/reusable/*` and must be used for Phase 5 UIs.
  - Task dialogs already fetch active-only vendor/material options (ensure this remains correct).

## Phase 5 Scope (What You Must Implement)
Phase 5 is defined in `.kiro/specs/multi-tenant-task-manager/tasks.md` under:
`## Phase 5: Materials and Vendors Vertical Slice (Backend -> Frontend)`.

IMPORTANT: `tasks.md` references two UI files that do not exist:
- `docs/ui/materials_list_view_screen.png` (missing)
- `docs/ui/vendors_list_view_screen.png` (missing)

Use the existing grid references instead:
- `docs/ui/materials_grid_view_screen.png`
- `docs/ui/vendors_grid_view_screen.png`

Materials/Vendors are grid-only per requirements (Requirement 22.4).

---

# Implementation Requirements (Phase 5)

## Backend

### 5.1 Material Controller Logic (Full Vertical Slice)
Implement these controller functions in `backend/controllers/materialController.js` (currently placeholders exist):
- `listMaterials` (extend to full canonical filters)
- `createMaterial`
- `getMaterial`
- `updateMaterial`
- `POST /api/materials/:materialId/restock`
- `GET /api/materials/:materialId/usage`
- `deleteMaterial` / `restoreMaterial`

Requirements to enforce (non-exhaustive):
- Canonical filters (Design + Tasks spec):
  - `page, limit, sortBy, sortOrder`
  - `search` (name/SKU/category match per requirements)
  - `category`, `status`, `sku`, `lowStockOnly`
  - `createdFrom`, `createdTo`
  - `includeDeleted`
  - `departmentId` (role-permitted)
  - `organizationId` (platform SuperAdmin only, if supported; keep validation consistent with `ensureOrgScopeQuery(...)`)
- Department scoping:
  - Non-platform actors: enforce material department = `req.user.department`.
  - Platform SuperAdmin: allow explicit `departmentId` and (if supported) `organizationId` query.
- Create/Update constraints:
  - Validate `name (2-200)`, `sku` (regex, unique per department), `category` enum, `unit (1-50)`, `price >= 0`, `status` enum, and inventory fields (`stockOnHand/lowStockThreshold/reorderQuantity >= 0`).
  - Derive `organization`, `department`, and `createdBy` from `req.user` unless explicitly permitted otherwise.
  - Enforce SKU stored uppercase.
  - All write operations must run in a MongoDB transaction.
- Restock behavior (CAN-019):
  - Must be atomic: increment `inventory.stockOnHand` and set `inventory.lastRestockedAt` in the same transactional flow.
  - Validate `quantity > 0`.
- Usage endpoint:
  - Return consumption history combining:
    - RoutineTask material usage.
    - TaskActivity material usage.
  - The response must support the Material Details UI usage table:
    - Task Name
    - Task Type
    - Date Used
    - Quantity
    - Task Status
    - Cost (= quantity * unit price at time of reporting; document the chosen semantics)
  - Support pagination (`page`, `limit`) and optional date range filtering (`from`, `to` or `createdFrom/createdTo`, but be consistent with validators + client query params).
- Delete/Restore:
  - Delete must be blocked when associated (CAN-015):
    - Check RoutineTask.materials and TaskActivity.materials using `.withDeleted()`.
    - If associated: return 409 CONFLICT_ERROR with guidance to set `status=INACTIVE`.
  - Restore must preserve soft-delete semantics.

Files to inspect/update while implementing:
- `backend/controllers/materialController.js`
- `backend/models/Material.js`
- `backend/middlewares/validators/materialValidators.js`
- `backend/routes/materialRoutes.js`
- `backend/utils/taskHelpers.js` (scoping helpers already exist)
- `backend/utils/helpers.js` (`withMongoTransaction`)

### 5.2 Vendor Controller Logic (Full Vertical Slice)
Implement these controller functions in `backend/controllers/vendorController.js` (currently placeholders exist):
- `listVendors` (extend to full canonical filters)
- `createVendor`
- `getVendor` (must include metrics)
- `updateVendor`
- `POST /api/vendors/:vendorId/contact`
- `deleteVendor` / `restoreVendor`

Requirements to enforce (non-exhaustive):
- Canonical filters:
  - `page, limit, sortBy, sortOrder`
  - `search` (name/email/phone)
  - `status`, `ratingMin`, `ratingMax`, `verifiedPartner`
  - `createdFrom`, `createdTo`
  - `includeDeleted`
  - `organizationId` (platform SuperAdmin only, if supported)
- Scoping:
  - Non-platform actors: vendors must be constrained to `req.user.organization`.
  - Platform SuperAdmin: allow cross-org only when explicitly supported and validated.
- Create/Update constraints:
  - Validate: name (2-200), email, phone (Ethiopian regex), optional website/location/address/description, status enum, partner flag, rating (1-5, 0.5 step).
  - Enforce uniqueness of name/email/phone per organization.
  - All write operations must run in a MongoDB transaction.
- Vendor metrics on detail:
  - Compute and return metrics required by UI and design spec:
    - total projects, active projects, completed projects
    - on-time delivery rate
    - average project duration
    - total spend (derived from project material costs)
  - Ensure metrics are tenant-safe and derived from ProjectTasks only.
- Contact vendor:
  - Must send email via backend email service (Nodemailer).
  - Role-gated per authorization matrix and requirements.
  - Support `ccMe` behavior. If `ccMe=true`, include the current user email as CC in the actual email headers (not just HTML text).
  - Do not write a DB log unless the PRD/spec explicitly adds one.
- Delete/Restore:
  - Delete must be blocked when associated (CAN-015):
    - Check ProjectTasks using `.withDeleted()`.
    - If associated: return 409 CONFLICT_ERROR with guidance to set `status=INACTIVE`.
  - Restore must preserve soft-delete semantics.

Files to inspect/update while implementing:
- `backend/controllers/vendorController.js`
- `backend/models/Vendor.js`
- `backend/middlewares/validators/vendorValidators.js`
- `backend/routes/vendorRoutes.js`
- `backend/services/emailService.js` (vendor contact email)
- `backend/config/email.js` (env config, enabled/disabled behavior)
- `backend/utils/taskHelpers.js`

### 5.3 Finalize Routes, Validators, and Service Hooks
Ensure end-to-end correctness of:
- Route middleware chains:
  - `requireAuth`
  - `validate(...)`
  - `authorize(resource, action)`
- Validators:
  - Must match canonical field validation and filter rules.
  - Must include association checks for delete (material/vendor) using `.withDeleted()`.
  - Must keep error messages user-friendly and aligned with 409 guidance.
- Response formats:
  - All list endpoints return `{ success, data: { <items>, pagination } }`.
  - All detail endpoints return `{ success, data: { <resource>, ...extras } }`.
  - All mutations return consistent `{ success, message, data? }` patterns.
- Vendor contact orchestration:
  - Must use the canonical email service, must not bypass auth/validation.
  - If any notification side-effect is added, it must respect preferences gating and tenancy rules.

### 5.4 Backend Manual Verification (Mandatory)
Do manual API verification for:
- Materials:
  - list filters (search/category/status/sku/lowStockOnly/date/includeDeleted)
  - create/update validation errors + success
  - restock atomicity (`stockOnHand` + `lastRestockedAt`)
  - usage endpoint payload correctness + pagination
  - delete conflict 409 when associated (RoutineTask/TaskActivity, including soft-deleted parents)
  - restore behavior
- Vendors:
  - list filters (search/status/rating range/verified partner/date/includeDeleted)
  - create/update validation errors + success
  - delete conflict 409 when associated (ProjectTasks, including soft-deleted)
  - restore behavior
  - contact vendor role-gating + email send behavior (enabled vs disabled transport)
- Tenancy:
  - cross-tenant access attempts return 403/404 as appropriate (no leakage).

## Frontend

### 5.5 Materials List + Details Flows
Replace placeholders and implement:
- `client/src/pages/dashboard/MaterialsPage.jsx`
- `client/src/pages/dashboard/MaterialDetailsPage.jsx`

UI parity references:
- `docs/ui/materials_grid_view_screen.png` (list page)
- `docs/ui/material_details_screen.png` (detail page)

Reusable components to use (existing):
- List page:
  - `client/src/components/reusable/MuiDataGrid.jsx`
  - `client/src/components/reusable/MuiDataGridToolbar.jsx`
  - `client/src/components/reusable/MuiPagination.jsx` (if needed alongside server pagination)
  - `client/src/components/reusable/MuiActionColumn.jsx`
  - `client/src/components/reusable/MuiSearchField.jsx`
  - `client/src/components/reusable/MuiFilterButton.jsx`
  - `client/src/components/reusable/MuiDialog.jsx` (create/edit/restock/filter dialogs)
  - `client/src/components/reusable/MuiDialogConfirm.jsx` (delete/restore confirm)
  - `client/src/components/reusable/MuiChip.jsx` (category/status/low-stock labels)
  - `client/src/components/reusable/MuiLoading.jsx`, `client/src/components/reusable/MuiEmptyState.jsx`
- Detail page:
  - `client/src/components/reusable/MuiStatCard.jsx`, `client/src/components/reusable/MuiProgress.jsx`
  - `client/src/components/reusable/MuiChip.jsx`
  - `client/src/components/reusable/MuiDialog.jsx` (edit/restock)
  - `client/src/components/reusable/MuiDataGrid.jsx` or a table component for usage history (must support pagination)

Key UI behaviors required:
- Grid-only view (no list-card mode) per Requirement 22.4.
- List columns must match requirements (Req 39):
  - Name + SKU
  - Category chip
  - Unit
  - Unit price
  - Created by
  - Actions (View/Edit/Delete/Restore)
  - Optional: Stock on hand, Low stock, Created date, Usage count
- Filter dialog must support:
  - category, status, low-stock toggle, date range, includeDeleted, search
- Material details must render:
  - Header metadata (icon/name/status/SKU/unit/unit price)
  - Actions: Edit, Restock
  - KPI cards: Total usage, Associated tasks, Usage rate
  - Usage history table: Task name/type/date/qty/status/cost
- CAN-021 enforcement:
  - No attachments section anywhere in materials detail.
- 409 conflict UX:
  - If delete is blocked by association, show a deterministic toast with CAN-015 guidance to set status INACTIVE instead.

API hooks to use (already exist in `client/src/services/api.js`):
- `useGetMaterialsQuery`, `useCreateMaterialMutation`, `useUpdateMaterialMutation`
- `useDeleteMaterialMutation`, `useRestoreMaterialMutation`
- `useRestockMaterialMutation`, `useGetMaterialUsageQuery`, `useGetMaterialQuery`

### 5.6 Vendors List + Details Flows
Replace placeholders and implement:
- `client/src/pages/dashboard/VendorsPage.jsx`
- `client/src/pages/dashboard/VendorDetailsPage.jsx`

UI parity references:
- `docs/ui/vendors_grid_view_screen.png` (list page)
- `docs/ui/vendor_details_screen.png` (detail page)

Reusable components to use (existing):
- List page:
  - `MuiDataGrid`, `MuiDataGridToolbar`, `MuiPagination`, `MuiActionColumn`
  - `MuiSearchField`, `MuiFilterButton`
  - `MuiDialog` (create/edit/filter/contact flows), `MuiDialogConfirm`
  - `MuiChip`, `MuiRating`
  - `MuiLoading`, `MuiEmptyState`
- Detail page:
  - `MuiRating`, `MuiChip`
  - `MuiStatCard`, `MuiProgress`
  - `MuiDataGrid` for associated ProjectTasks table
  - `MuiDialog` for contact vendor workflow

Key UI behaviors required:
- Grid-only view (no list-card mode) per Requirement 22.4.
- List columns must match requirements (Req 38):
  - Vendor name
  - Contact info (email + phone)
  - Rating stars
  - Projects (active/total)
  - Actions (View/Edit/Delete/Restore)
- Filter dialog must support:
  - status, rating range, verified partner, includeDeleted, search
- Vendor details must render:
  - Header with rating stars, rating count, verified partner badge, contact info
  - Actions: Edit, Contact vendor
  - Metrics cards: active projects, avg duration, total spend (fiscal quarter) with trend pills (if included in API)
  - Projects list table (ProjectTasks) with search/filter
- Contact vendor dialog:
  - Fields: subject, message, ccMe checkbox
  - Must respect backend role gating and show user-friendly errors
- 409 conflict UX:
  - If delete is blocked by association, show a deterministic toast with CAN-015 guidance to set status INACTIVE instead.

API hooks to use (already exist in `client/src/services/api.js`):
- `useGetVendorsQuery`, `useCreateVendorMutation`, `useUpdateVendorMutation`
- `useDeleteVendorMutation`, `useRestoreVendorMutation`
- `useGetVendorQuery`, `useContactVendorMutation`

### 5.7 Integrate Materials/Vendors With Task Workflows
Update task workflows so they remain aligned with Phase 5 semantics:
- Task dialogs must use active-only vendor/material option sets:
  - Vendors: `status=ACTIVE` only
  - Materials: `status=ACTIVE` only
- Ensure inactive resources remain viewable in their own list/detail pages but cannot be newly assigned to tasks.
- Ensure delete conflicts for associated materials/vendors surface correct guidance (status INACTIVE) and do not break session continuity.
- Keep enum/status chip mappings consistent across Tasks/Materials/Vendors (CAN-013).

Reusable components to leverage:
- `client/src/components/material/MaterialSelectAutocomplete.jsx` (wraps `MuiMultiSelect`)
- `client/src/components/vendor/VendorSelectAutocomplete.jsx` (wraps `MuiSelectAutocomplete`)
- `client/src/components/reusable/MuiSelectAutocomplete.jsx`, `MuiMultiSelect.jsx`, `MuiChip.jsx`, `MuiDialogConfirm.jsx`

### 5.8 Frontend Manual Verification
Manual validation only (no automated frontend tests):
- Validate materials list/detail flows against UI images.
- Validate vendors list/detail flows against UI images.
- Validate create/edit/delete/restore and includeDeleted toggles.
- Validate restock flow and usage-history correctness.
- Validate vendor contact flow + role gating + error handling.
- Validate 409 conflicts display correct guidance.

---

# Implementation Backlog Items That Must Be Addressed During Phase 5 (Carryover)
These are required to complete Phase 5 end-to-end in the current codebase:
- Replace route placeholders for Materials/Vendors pages with full implementations:
  - `client/src/pages/dashboard/MaterialsPage.jsx`
  - `client/src/pages/dashboard/MaterialDetailsPage.jsx`
  - `client/src/pages/dashboard/VendorsPage.jsx`
  - `client/src/pages/dashboard/VendorDetailsPage.jsx`
- Add missing DataGrid column modules and export them:
  - `client/src/components/columns/materialColumns.js`
  - `client/src/components/columns/vendorColumns.js`
  - Update `client/src/components/columns/index.js` exports accordingly.
- Ensure vendor contact backend email supports real CC headers when `ccMe=true`:
  - Update `backend/services/emailService.js` and/or vendor controller accordingly.
- Ensure backend list endpoints accept the same query param names the client sends (no hidden normalization):
  - Client uses `buildListQueryParams(...)` which passes keys as-is.
- Ensure Materials/Vendors detail routes exist and are reachable via global search `routeHint` values:
  - `/dashboard/materials/:materialId`
  - `/dashboard/vendors/:vendorId`

---

# Definition Of Done (Phase 5)
Phase 5 is done only when:
- Backend:
  - All Material/Vendor endpoints are implemented (no placeholders), transaction-safe, tenant-safe, and validator-aligned.
  - Delete association checks use `.withDeleted()` and return canonical 409 guidance.
  - Vendor detail returns required metrics and vendor contact sends emails via configured transport.
  - Manual verification checklist passes.
- Client:
  - Materials/Vendors list + details pages match `docs/ui/*` parity and requirements (grid-only).
  - Reusable components are used consistently (no ad-hoc duplicated patterns).
  - All mutations update UI state correctly (pagination/filter state stable, includeDeleted semantics correct).
  - 409 conflicts show correct guidance to set INACTIVE.
- Quality:
  - `npm --prefix client run lint` passes.
  - `npm --prefix client run build` passes (in a compatible Node environment).
  - Backend `node --check` passes for modified modules.
- Review gate:
  - Stop and ask the user for review before any Step 7 Post-Git actions.


