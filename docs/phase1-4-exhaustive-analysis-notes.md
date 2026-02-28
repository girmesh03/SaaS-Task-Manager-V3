# Phase 1-4 Exhaustive Analysis Notes

This document is the Step-2 analysis artifact required by `.kiro/steering/task-execution-protocol.md`.

## Snapshot
- Generated (UTC): `2026-02-26 15:04:29Z`
- Repo root: `/mnt/e/1.SaaS-Task-Manager-V3/SaaS-Task-Manager-V3`
- Git branch: `feature/perfection-multi-tenant-hardening`
- Git HEAD: `1d21edf`
- Git status: `## feature/perfection-multi-tenant-hardening`
- Remote sync note: `git fetch origin` failed in this environment due to missing SSH key (`Permission denied (publickey)`).

## Source-of-Truth Inputs Reviewed
- `docs/product-requirements-document-new.md` (PRD; canonical contracts)
- `docs/ui/*` (visual parity references)
- `docs/phase1-3-compliance-report.md` (do-not-regress fixes; with explicit prompt overrides)
- `.kiro/steering/*` (protocol + engineering rules)
- `.kiro/specs/multi-tenant-task-manager/{requirements,design,tasks}.md` (feature scope + design)

## Locked Decisions (Per Prompt + Repo Reality)
- **Preferences schema**: use PRD/current schema already implemented in `backend/models/User.js` and mirrored in `client/src/utils/constants.js`:
  - `preferences.notifications.{browserEnabled,emailEnabled,inAppEnabled,emailEvents,inAppEvents}`
  - `preferences.appearance.{themeMode,language,dateFormat,timeFormat,timezone}`
- **Organization switching UX**: remove organization switching/selection from sidebar and remove related backend list endpoint used only for switching (prompt override).
- **Settings navigation**: `/dashboard/settings` is **org-level placeholder** and **SuperAdmin-only**; user settings live under `/dashboard/users/:userId/settings/:tabNumber` with tabs 0-3 (Profile/Account/Notifications/Appearance).
- **Attachment upload**: keep code ready, but disable uploads for now (prompt override).

## High-Risk Gaps Identified (Must Be Addressed)
- Notifications: backend controller is placeholder (`backend/controllers/notificationController.js`); client bell has no menu; preference gating not enforced at creation/emit sites.
- Global search: no backend search route; client dialog is placeholder-only.
- Preferences: backend update merge is not deep for `emailEvents`/`inAppEvents`; validators missing nested event keys and `appearance.language`.
- Org switching: full client-side org selector exists; departments filter supports `organizationId`; backend mounts `/api/organizations` to support it (must remove).
- DataGrid: several detail grids omit `rowCount` (must pass explicitly).
- Authorization: `DepartmentDetailsHeader.jsx` uses task-create permission for "Add User" button disabling (incorrect).
- Public routes: `PublicRouteLayout.jsx` calls `refreshSession()`; prompt requires refresh/check session only for protected routes.
- Theme: `MuiThemeDropDown.jsx` uses `useColorScheme()` but app uses `ThemeProvider` only; theme mode is not applied from user preferences.

## Previously Implemented Task Patterns (Phases 1-4) (Protocol Step 3)
This section captures the dominant architectural patterns established by the already-implemented Phase 1-4 work so new changes can stay consistent.

### Backend patterns
- **Validated input only**: controllers are expected to read from `req.validated.{body,params,query}` (see `backend/middlewares/validation.js`) rather than `req.body/req.params/req.query`.
- **Transactions for writes**: write controllers wrap multi-document mutations in `withMongoTransaction(...)` (see `backend/utils/helpers.js`) and propagate the session into all model/service operations.
- **Soft delete everywhere**: all resources use the `softDelete` plugin (`withDeleted()`, `softDelete()`, restore flows) rather than hard deletes.
- **Authorization via matrix + target**: routes use `authorize(resource, operation)` and validators commonly attach `req.authorizationTarget` for ownership/scope evaluation (notably tasks/activities/comments/attachments). Missing targets cause overly-permissive scope evaluation.
- **Socket emission**: socket events are emitted via `backend/services/socketService.js` helpers (`emitToUser`, `emitToDepartment`, `emitToOrganization`, `emitToTask`) with canonical event names in `backend/utils/constants.js`.

### Frontend patterns
- **Page-container ownership**: route pages under `client/src/pages/dashboard/*` own data fetching + loading/error orchestration; domain components focus on rendering (see Departments/Users/TaskDetails pages).
- **Domain grouping**: domain components are grouped under `client/src/components/<domain>/` with reusable wrappers under `client/src/components/reusable/`.
- **Authorization gating**: UI uses `useAuthorization().can(...)` checks with `target`/`params` context for enabling/disabling and conditional visibility.
- **Responsive rules via hooks**: breakpoints come from `useResponsive()` and targeted `useMediaQuery()` for `<600` / `<768` UX constraints.
- **RTK Query + socket invalidation**: data is fetched via `client/src/services/api.js`; realtime cache updates are handled by `client/src/hooks/useSocket.js` invalidating tags.

## Exhaustive Inventory (Tracked Files)
The lists below are derived by reading each tracked file end-to-end (byte-for-byte for hashes; text scanned for exports/tags).

### Backend (`backend/*`)

| Path | Type | Lines / Size | Exports | Tags | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `backend/app.js` | text `.js` | 63 | default |  | `a10964260449c070eced86ba75da7905fbec29e20c0ff9f9a7bfb405dc606d12` |
| `backend/config/allowedOrigins.js` | text `.js` | 30 | getAllowedOrigins, allowedOrigins, default |  | `c3c7b82985b63e99b9e99f0e6b8481e9c4568bc8b40ac5392f7a5204441cb05d` |
| `backend/config/authorizationMatrix.json` | text `.json` | 480 |  | org switching | `ea94efc92ed849f8dbdce06fcfd28c35c864c5639d98915edb773908d8082c89` |
| `backend/config/cloudinary.js` | text `.js` | 58 | getCloudinaryConfig, default | cloudinary | `32e511126382d1901f27049fd0f2c3142b9cc332a6183561856378181de7448e` |
| `backend/config/corsOptions.js` | text `.js` | 30 | corsOptions, default |  | `bd0ee271bbb2d4a6b646d9ec60c7e49b3ef20352df521acf48b8e6387948ba31` |
| `backend/config/db.js` | text `.js` | 86 | connectDB, disconnectDB, getDbState, default |  | `23ef4dc989d013a8158a9005ba655bbcb41afb648e2f26577c93a686856a0a9b` |
| `backend/config/email.js` | text `.js` | 61 | getEmailConfig, default |  | `f8d9609cdcee29a9fb8d0a2b1e9200dfaf253d7b7e450f24f163973c3fb2501a` |
| `backend/config/index.js` | text `.js` | 10 |  | cloudinary | `c344e6454856d2fe0d10c9634ded8a43caab81746a093e2c1836d55796ae3a34` |
| `backend/controllers/attachmentController.js` | text `.js` | 510 | createAttachment, deleteAttachment, restoreAttachment, default | req.validated, socket emit, softDelete/withDeleted, withMongoTransaction | `ca1a635ade7396153a7e7c2fb3efb3aa704f01f66647300ddbcbe7d4c4e39877` |
| `backend/controllers/authController.js` | text `.js` | 781 | register, verifyEmail, resendVerification, login, refresh, logout, ..., default | org switching, preferences, req.validated, softDelete/withDeleted, withMongoTransaction | `8420a4172ab1a54f726ebda80edd24fc5fdb82b27340c681e6c66ad3b246bad8` |
| `backend/controllers/controllerPlaceholders.js` | text `.js` | 65 | createPlaceholderController, default |  | `794a04553d75a46f14bdbbb3e77f35c96fcfdd15553664c3ff3d0de197862ff7` |
| `backend/controllers/dashboardController.js` | text `.js` | 15 | getDashboardOverview, getDepartmentDashboard, getDepartmentActivity, default |  | `3887edd9c0c452d6e3da38edeb8132b058958217f7df8f29e6150541842da72f` |
| `backend/controllers/departmentController.js` | text `.js` | 1147 | listDepartments, createDepartment, getDepartment, getDepartmentDashboard, getDepartmentActivity, updateDepartment, ..., default | req.validated, socket emit, softDelete/withDeleted, withMongoTransaction | `cac4a712e842599e17406e3f5787c0f15a42a9ab405083777d6ab618eb358b9a` |
| `backend/controllers/index.js` | text `.js` | 23 | CONTROLLERS_PHASE |  | `876f24a244160f7a3163eccd2d9eb3c9719a551f1fbe69f5e82e10a4c40f5305` |
| `backend/controllers/materialController.js` | text `.js` | 119 | listMaterials, createMaterial, getMaterial, getMaterialUsage, updateMaterial, restockMaterial, ..., default | req.validated | `5a21c0e5d778612cf14432ed8e4dd163e10ee8577003aaf5fa3e10a5529d99a0` |
| `backend/controllers/notificationController.js` | text `.js` | 17 | listNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification, default |  | `377c6ea3d0587c494fbd1f1cf274876ae28f09001713dd731f5a747427c89649` |
| `backend/controllers/organizationController.js` | text `.js` | 100 | listOrganizations, createOrganization, getOrganization, updateOrganization, deleteOrganization, restoreOrganization, default | org switching, req.validated | `ee7b62d6dc00019f8c4302f12fba9517fa5000a81c4a507aff1074325b6c74ab` |
| `backend/controllers/taskActivityController.js` | text `.js` | 1151 | listTaskActivities, createTaskActivity, getTaskActivity, updateTaskActivity, deleteTaskActivity, restoreTaskActivity, default | req.validated, socket emit, softDelete/withDeleted, withMongoTransaction | `02c05b0644d3bdc1f69ab04d926557ffe2ba4e1946aadb16e1122c73c6d7217e` |
| `backend/controllers/taskCommentController.js` | text `.js` | 1176 | listTaskComments, createTaskComment, getTaskComment, updateTaskComment, deleteTaskComment, restoreTaskComment, default | req.validated, socket emit, softDelete/withDeleted, withMongoTransaction | `d700ec806588a0ca88fb6164a0f67779e12cdde97591b50f7e42c2ab6aa5af7d` |
| `backend/controllers/taskController.js` | text `.js` | 1899 | listTasks, createTask, getTask, updateTask, deleteTask, restoreTask, default | req.validated, socket emit, softDelete/withDeleted, withMongoTransaction | `e154d88483a804fa128724492ba435460a2d55e3d77dd0688afd39bdb8782d2f` |
| `backend/controllers/userController.js` | text `.js` | 1310 | listUsers, createUser, getUser, getUserActivity, getUserPerformance, updateUser, ..., default | org switching, preferences, req.validated, socket emit, softDelete/withDeleted, withMongoTransaction | `a99ec01ca9ba67df56524a4b15ef11ff4bf9d27645b51048addbc8587caa4f05` |
| `backend/controllers/vendorController.js` | text `.js` | 94 | listVendors, createVendor, getVendor, updateVendor, contactVendor, deleteVendor, ..., default | req.validated | `aac41c5b334d426d2fb9a670230b57462c67533cf8635b6c36224ddaea104da3` |
| `backend/middlewares/authMiddleware.js` | text `.js` | 167 | requireAuth, optionalAuth, default | softDelete/withDeleted | `2d02f4eb3dd901c17ca53aee55322688e6d7e2aac701ecb305861314476a64a3` |
| `backend/middlewares/authorization.js` | text `.js` | 204 | authorize, default | req.validated | `2983da79ea235bdcb306a74c4766c463f619f955a873316115947e68dd5c4436` |
| `backend/middlewares/errorHandler.js` | text `.js` | 73 | errorHandler, default |  | `0e0f2e687f129cf8a2a86f232699c39d361dcc90eeceff99aa17c64f1e047876` |
| `backend/middlewares/index.js` | text `.js` | 11 |  |  | `6d0c7b4db27e5d63844467aa1f5e88d686030dc2ae26642eca8a3c09d3c0f1d5` |
| `backend/middlewares/notFound.js` | text `.js` | 20 | notFound, default |  | `2dafc6582efb6074c10f13bd86c1008a6396905374604b1f4f60a5c2602d609a` |
| `backend/middlewares/rateLimiter.js` | text `.js` | 44 | authRateLimiter, apiRateLimiter, default |  | `609729b60689b4e1b9b35fe8e3f9df736b21f273b0df8b0c05744aa7562a14b6` |
| `backend/middlewares/validation.js` | text `.js` | 67 | runValidation, validate, default | req.validated | `a0cc70bf9d734ad94487e59296bd355e10a45aa113cbadac6584a2d22b396857` |
| `backend/middlewares/validators/attachmentValidators.js` | text `.js` | 132 | createAttachmentValidators, attachmentIdValidators, deleteAttachmentValidators, restoreAttachmentValidators | cloudinary, softDelete/withDeleted | `83a54359f15951cef48924f218dc62aba7e097f84f28cb473dab38eb2fad2ebd` |
| `backend/middlewares/validators/authValidators.js` | text `.js` | 258 | registerValidators, verifyEmailValidators, resendVerificationValidators, loginValidators, forgotPasswordValidators, resetPasswordValidators, ... | org switching | `1c0ecf91ab97572142edda5b025b8b7ce11630e79417d4a8f332ce89430d7ef2` |
| `backend/middlewares/validators/dashboardValidators.js` | text `.js` | 64 | dashboardOverviewValidators, departmentDashboardPathValidators, departmentOverviewValidators, departmentActivityFeedValidators | softDelete/withDeleted | `e48560b47dd0b2f6794f1e0aa9b13fde8aab25ad03eef291dfa0632d62db2255` |
| `backend/middlewares/validators/departmentValidators.js` | text `.js` | 187 | listDepartmentValidators, createDepartmentValidators, departmentIdValidators, updateDepartmentValidators, deleteDepartmentValidators, restoreDepartmentValidators, ... | softDelete/withDeleted | `7d073b168f7f4a5d182b0683f0037f74064e791c414dfe238063b13b4d8ef861` |
| `backend/middlewares/validators/index.js` | text `.js` | 24 | VALIDATORS_PHASE |  | `73ea62c2ea0f33d3796dcbbf3c56cc63af204ce76b9dbcd6b8eeab379dd452a3` |
| `backend/middlewares/validators/materialValidators.js` | text `.js` | 268 | listMaterialValidators, createMaterialValidators, materialIdValidators, updateMaterialValidators, restockMaterialValidators, deleteMaterialValidators, ... | softDelete/withDeleted | `02d6981b10229d9e5d96310303dccade24357d66c1e7d02a154529040e831c03` |
| `backend/middlewares/validators/notificationValidators.js` | text `.js` | 71 | listNotificationValidators, notificationIdValidators, markNotificationReadValidators, markAllNotificationsReadValidators, deleteNotificationValidators | softDelete/withDeleted | `eea44441a228c034aaea559982aded2723424c69fa5c81fb2229dfeb2134abe0` |
| `backend/middlewares/validators/organizationValidators.js` | text `.js` | 172 | listOrganizationValidators, createOrganizationValidators, organizationIdValidators, updateOrganizationValidators, deleteOrganizationValidators, restoreOrganizationValidators | org switching, softDelete/withDeleted | `e0deda9962d97cf54cdf9821b126755b626aef72b705ff98b1a6e36ad5144957` |
| `backend/middlewares/validators/shared.js` | text `.js` | 142 | paginationValidators, csvEnumQuery, csvObjectIdQuery, isoDateQuery, objectIdParam, parseCsvList, ... |  | `a71b246de41b7de3945e2d9ea3fdd9c53c6e95e99b14b2dcc249e6c429ed342e` |
| `backend/middlewares/validators/taskActivityValidators.js` | text `.js` | 125 | taskActivityPathValidators, createTaskActivityValidators, updateTaskActivityValidators, taskActivityByIdValidators | softDelete/withDeleted | `cf6473ab3d6fbfffcc0e6a0702efa5f92af7444de93fa2b4ea003a5be7d7c8f8` |
| `backend/middlewares/validators/taskCommentValidators.js` | text `.js` | 93 | taskCommentPathValidators, createTaskCommentValidators, updateTaskCommentValidators, taskCommentByIdValidators | softDelete/withDeleted | `41a3b28bdac5c74dab5e4e4c744eec19b977cf7c62fa69565d40cf6aa0db3956` |
| `backend/middlewares/validators/taskValidators.js` | text `.js` | 370 | listTaskValidators, createTaskValidators, taskIdValidators, updateTaskValidators, deleteTaskValidators, restoreTaskValidators, ... | softDelete/withDeleted | `33d5131aa32ba8577a7598a031f8a95575f328fe058215a6d8e38cc30408b9dc` |
| `backend/middlewares/validators/userValidators.js` | text `.js` | 388 | listUsersValidators, createUserValidators, userIdValidators, updateUserValidators, updateUserPreferencesValidators, updateUserSecurityValidators, ... | preferences, softDelete/withDeleted | `3b484fd1db8829176f8b97f7b69dc895131824b67fcf73ab1aacd256a36a2f86` |
| `backend/middlewares/validators/vendorValidators.js` | text `.js` | 294 | listVendorValidators, createVendorValidators, vendorIdValidators, updateVendorValidators, contactVendorValidators, deleteVendorValidators, ... | softDelete/withDeleted | `971471331b23308cfb42a3bc6b2fc10e4b0285cc202f384f4d269e5ef283c354` |
| `backend/mock/data.js` | text `.js` | 542 | PLATFORM_SEED_ENV_KEYS, getPlatformSeedFromEnv, getPhaseThreeSeedBlueprint, getPhaseThreeDescriptor | org switching | `a8cfff772542e795ee56604526c9551322703512e7a63d4aaf81a34138499d1b` |
| `backend/mock/dbUtils.js` | text `.js` | 59 | assertDevelopmentRuntime, wipeDatabase, default |  | `6e1a7038e225542737df9b2e7ae90f9f667cd51d89f6cb7938d7a3546e2a0239` |
| `backend/mock/phase4Seed.js` | text `.js` | 1449 | seedPhaseFourForOrganization, default | cloudinary | `2b1639ca710197a38029fc56db629f54ced6b2f3e65579e27a29eccf25d232b9` |
| `backend/mock/seed.js` | text `.js` | 309 |  | org switching, softDelete/withDeleted, withMongoTransaction | `7cc104ce28f3ff54c290c046eea981691f7b859fd4d2e94cf3bd00ad708a607e` |
| `backend/mock/wipe.js` | text `.js` | 37 |  |  | `43f6d679c3d1d93c4374711dd4270f46dee26c3e8417f7cd73702c55275a9e72` |
| `backend/models/AssignedTask.js` | text `.js` | 67 | default |  | `39edf164b9e3fecdf9b0ba19a33f85ee1265507013bd00ea0c8037e3df46bd65` |
| `backend/models/Attachment.js` | text `.js` | 105 | default | cloudinary, org switching, softDelete/withDeleted | `a2a08448a71c782414ecf0efa4693bc09d6b336e136ae49542cff99f0a6c9d3e` |
| `backend/models/Department.js` | text `.js` | 101 | default | org switching, softDelete/withDeleted | `a6381111efebbd287cd2792d6284d8ddb6caf9db1998202e508f96b1023f8339` |
| `backend/models/Material.js` | text `.js` | 149 | default | org switching, softDelete/withDeleted | `e70485d86d9ec130c49b55e4040b087637da4b95a11973dbb5065b6fe1190af6` |
| `backend/models/Notification.js` | text `.js` | 109 | default | org switching, softDelete/withDeleted | `290fae4575e6e62f44b9ebb88332e5772cdf336b47ac4bfa106ceadc9feb4a30` |
| `backend/models/Organization.js` | text `.js` | 154 | default | org switching, softDelete/withDeleted | `817b31142781dd8850f621c9903d48785132da187bad83f76462c0c8e71172bf` |
| `backend/models/ProjectTask.js` | text `.js` | 43 | default |  | `e777845902afd3976dbf75ba4cad5b89dd20fcf7c20758396b871e049cecc49d` |
| `backend/models/RoutineTask.js` | text `.js` | 64 | default |  | `14136839e253479b959f59c1a53f12370ca612d12c242d75c2e0986294b2d8aa` |
| `backend/models/Task.js` | text `.js` | 187 | TASK_PARENT_MODEL_VALUES, default | org switching, softDelete/withDeleted | `01e6f0edeb7fc6e32fbb32a55261629d628c9f564858c4da98959b7e8aa8966d` |
| `backend/models/TaskActivity.js` | text `.js` | 128 | default | org switching, softDelete/withDeleted | `7a771e12dcbfc59c79a3c0ffe57dd8a394412b149ad64b7df13c88066ee77ad9` |
| `backend/models/TaskComment.js` | text `.js` | 104 | default | org switching, softDelete/withDeleted | `90c4c303fcc365409bcbee808f08e23c3b0d239502ad5a0a1637fea148e471fc` |
| `backend/models/User.js` | text `.js` | 453 | default | org switching, preferences, softDelete/withDeleted | `4a88ab1cfe7341b3253abe3081792e04e1ca073dffff692a169fcb84182995eb` |
| `backend/models/Vendor.js` | text `.js` | 142 | default | org switching, softDelete/withDeleted | `e82e7db23ad219b738abca044f1cbbad941209fc4531207942aed571c0b1d9b5` |
| `backend/models/index.js` | text `.js` | 40 | MODEL_LAYER_PHASE | org switching | `b2bc6f6a202233ad09a5e2db6162d0f8acc1d41fde11d4eabb02eba4925480b0` |
| `backend/models/plugins/index.js` | text `.js` | 7 |  | softDelete/withDeleted | `caf718d86d24b0e93c0c21beb84918e8b087a9eacd813a57d77df8b090a0e3d2` |
| `backend/models/plugins/softDelete.js` | text `.js` | 359 | default | softDelete/withDeleted | `beaa8f030fa7405526f2cf78d3e5002684b85460cfd0cf607de59d575d2724b1` |
| `backend/package-lock.json` | text `.json` | 2393 |  |  | `9b0c16617b8dc7557885462ca2e313f907ace7e21b906c2363217ea5a25d9696` |
| `backend/package.json` | text `.json` | 45 |  |  | `b332487f773b366bc3070b69277d7a222f4f99595254f6bdfbc122368f0bbf81` |
| `backend/routes/attachmentRoutes.js` | text `.js` | 44 | default |  | `8080c831ed774c4768629ec1e4862b9eb3475d9c51bdbab94dd8a1510b77549a` |
| `backend/routes/authRoutes.js` | text `.js` | 62 | default |  | `2b2b923548eb7ce0f62b1a8d461521700687f5c2757df90e22d7b3a0bfe81703` |
| `backend/routes/dashboardRoutes.js` | text `.js` | 22 | default | org switching | `23c6280d90c55c72ecd8de10bd06760d5695a7dca8515cace7686729d19d6600` |
| `backend/routes/departmentRoutes.js` | text `.js` | 89 | default |  | `548fc8daca6f026c0c9cd524b2c9d46adabcf0f6cf60e2d8219f800e8a2cde9f` |
| `backend/routes/index.js` | text `.js` | 42 | default | org switching | `48d641c6c29313ad3d9d98cee53880634db56e388d23556438f9bf520c8ba434` |
| `backend/routes/materialRoutes.js` | text `.js` | 89 | default |  | `e7c9ed7752cdd0f2a0bcdabc624e0165dcf6d844871ed150d3bea1d7639acada` |
| `backend/routes/notificationRoutes.js` | text `.js` | 53 | default |  | `5524974b1b5ce56fe21ed1b8b8474529663a2e85847fff880c5b48338eb2ebc9` |
| `backend/routes/organizationRoutes.js` | text `.js` | 22 | default | org switching | `612fe01aad6509abc09eb2b6718b41e585b5ee16c5b21d9aa6b6352a0a317fda` |
| `backend/routes/taskActivityRoutes.js` | text `.js` | 69 | default |  | `7879b45d2b4bd1fdc569d1f20785c2733095c324b2f54575e0799b3beff6d1e4` |
| `backend/routes/taskCommentRoutes.js` | text `.js` | 69 | default |  | `bf672ff1747882ed1df8c9268d463c7f2d8579cdbee289908d3d2037142fef0a` |
| `backend/routes/taskRoutes.js` | text `.js` | 47 | default |  | `b57132685f730a90267a31ff0ac15e1f761525b5e76fabe99a6634053c11d749` |
| `backend/routes/userRoutes.js` | text `.js` | 95 | default | preferences | `10d0e2ba8bba147363ba64fa1b42bf806fc0a4fe79be4689d35299fcd04d782c` |
| `backend/routes/vendorRoutes.js` | text `.js` | 68 | default |  | `cd164e70b5107279045dffe9fab746bf70a3aad000ea168a363d4bfb0fb91054` |
| `backend/server.js` | text `.js` | 123 |  |  | `706303cd6f7a724c2ecf7efb3063717a3fcb18bca0565ee2e858d0fab3309667` |
| `backend/services/emailService.js` | text `.js` | 170 | initializeEmailService, sendEmail, sendVerificationEmail, sendWelcomeEmail, sendPasswordResetEmail, sendVendorContactEmail, default |  | `a04bfb56a76d135ed8b315d977541ae6c429cbf9713eea6e312c686181a04a3a` |
| `backend/services/index.js` | text `.js` | 14 | SERVICES_PHASE |  | `f77e1f61c76f8b83c87730ab9d38b5968b13a76322b741933fcc85437a59e759` |
| `backend/services/notificationService.js` | text `.js` | 168 | createNotification, listNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification, sendOptionalNotificationEmail, ..., default | softDelete/withDeleted | `9ef701c01465a1e94eb4d3b5264b213d0e2219c07b2fbf9d6814d7391a85550f` |
| `backend/services/socketService.js` | text `.js` | 295 | initializeSocketService, getSocketService, emitToUser, emitToOrganization, emitToDepartment, emitToTask, ..., default | socket emit, softDelete/withDeleted | `38a005636769a41b923417e15c4370f8fada44d1422247cf2d4f8e7b6bc1f66c` |
| `backend/services/taskInventoryService.js` | text `.js` | 116 | applyMaterialInventoryDeltas, default | softDelete/withDeleted | `5770c7593f92b8a1a9c150b8531d0011debfe48fb75d31b6eed4308d1d5d0a09` |
| `backend/tests/phase4/attachment-controller.test.js` | text `.js` | 127 |  | cloudinary, softDelete/withDeleted | `78e07d27f201927cf94526c6f8caa6e72019ffe1ee6077e38b771731e4604be1` |
| `backend/tests/phase4/attachment-validators.test.js` | text `.js` | 91 |  | cloudinary | `503b3e182de80dbb0879655ad1362a6350fe859bee28d6962eda08006b891f65` |
| `backend/tests/phase4/seed-phase4-fixtures.js` | text `.js` | 337 |  | org switching, softDelete/withDeleted | `67ca7fc8f672a5053c2e6851430159cad8090910db073e80a0f77c8b6c27949b` |
| `backend/tests/phase4/task-controller.test.js` | text `.js` | 210 |  | softDelete/withDeleted | `036b105653802b664230355b4f9d773972324298616092f671a3c2f206476195` |
| `backend/tests/phase4/task-validators.test.js` | text `.js` | 91 |  |  | `205ced661b8bd68d53baabf4f678b1f217894fb93a46980794d77f8baa443b24` |
| `backend/tests/phase4/taskActivity-controller.test.js` | text `.js` | 161 |  | softDelete/withDeleted | `d379971a8956fe9f5f30264e52c838f171dc2d0d704ff3617840b45eb447f15e` |
| `backend/tests/phase4/taskActivity-validators.test.js` | text `.js` | 83 |  |  | `4853216cfbd7acf1874cbad4ffd05456f1f7fad6cef492af2dbcfcac7b474405` |
| `backend/tests/phase4/taskComment-controller.test.js` | text `.js` | 205 |  | softDelete/withDeleted | `89c1d0781b8a96440b4cc51d4d0f336c2bfb2a8df395a92aecefe7d100127be8` |
| `backend/tests/phase4/taskComment-validators.test.js` | text `.js` | 58 |  | req.validated | `9c8d8d4611dce6da22e499e3bc3109919c59e61e67cd43971e8efd69a52010fb` |
| `backend/tests/phase4/test-helpers.js` | text `.js` | 409 | assert, buildReq, buildRes, runController, setupDb, teardownDb, ... | org switching | `6e8c2239954a2b60bb9160f4346dccdcfbb7bad395ff6050a6c007cfcd43c279` |
| `backend/utils/constants.js` | text `.js` | 485 | APP_NAME, NODE_ENVS, USER_ROLES, USER_STATUS, DEPARTMENT_STATUS, MATERIAL_STATUS, ... | cloudinary, org switching, socket emit, softDelete/withDeleted | `e4d8487c0f962f80aba79b7382a2fd6352bd902b0e3f0511e70ecae448ad8af2` |
| `backend/utils/env.js` | text `.js` | 113 | resolveEnvironment, applyResolvedEnvironment |  | `0465bde618e1452c8c67c4b2c1677b3496005de257ee5ff672bcde81e9fa2356` |
| `backend/utils/errors.js` | text `.js` | 134 | AppError, ValidationError, UnauthenticatedError, UnauthorizedError, NotFoundError, ConflictError, ... |  | `4ad4b6103aeabb0f10490ea26280de40684701753ba6572c791be9cdd2933e81` |
| `backend/utils/helpers.js` | text `.js` | 297 | parsePagination, toUTCISOString, buildSuccessResponse, buildPaginatedResponse, pickDefined, normalizeId, ... | withMongoTransaction | `080d633c4e9d081637a4f34ab1d662b307c4c11894b996ce29beb64318071811` |
| `backend/utils/index.js` | text `.js` | 11 |  |  | `d6f2cb644574b5475c460d41dd25f8a17147efe8169f9e0bd24ad3b5a345e3ad` |
| `backend/utils/logger.js` | text `.js` | 89 | logger, logWithContext, morganStream, default |  | `572a53614a1858b10f35902a116cddea8de250ef9ffacb730a17367cacb2bbf5` |
| `backend/utils/taskHelpers.js` | text `.js` | 223 | isPlatformSuperAdmin, ensureOrgScopeQuery, buildPaginationMeta, parseCsv, buildDateRangeFilter, normalizeTags, ..., default |  | `d4581cf0a1995a334867fba6c790fe6e2d094eccfa5840166a337a14613443ee` |
| `backend/utils/validateEnv.js` | text `.js` | 91 | validateEnv | cloudinary | `339fe6c1cc8964467d533794f167a84b8edc6530943d41053932ff15098545d9` |

### Client (`client/*`)

| Path | Type | Lines / Size | Exports | Tags | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `client/eslint.config.js` | text `.js` | 30 | default |  | `da0cbf3213f2994741024e2aa5165d017e0345f389dcd2f8a0db97fee7289d1b` |
| `client/index.html` | text `.html` | 14 |  |  | `82c433171a09ea108a57c620cc49b650edf5ee8d92159b59ada8d81d8eaadcc7` |
| `client/package-lock.json` | text `.json` | 5123 |  |  | `1f3b4740d3c0d779e465978184bf47288aa200c8493eb496f76e9ffce4a6893f` |
| `client/package.json` | text `.json` | 53 |  |  | `a346256e987306891e1b633e37dd1f7d3240dae5f49df88f7142e0b314c367ec` |
| `client/public/react.svg` | binary `.svg` | 4126 bytes |  |  | `35ef61ed53b323ae94a16a8ec659b3d0af3880698791133f23b084085ab1c2e5` |
| `client/public/vite.svg` | binary `.svg` | 1497 bytes |  |  | `4a748afd443918bb16591c834c401dae33e87861ab5dbad0811c3a3b4a9214fb` |
| `client/src/assets/notFound_404.svg` | binary `.svg` | 3974 bytes |  |  | `d50553300bb6080f534158434a595e2ea5f0270886e893f6b502a317e7122952` |
| `client/src/components/attachment/index.js` | text `.js` | 6 | ATTACHMENT_COMPONENTS_PHASE |  | `6e43584a41ce2294e090fe672d2174c43e89e420cd9401f1fe4ae04bab2cc687` |
| `client/src/components/auth/RegisterAdminUserStep.jsx` | text `.jsx` | 227 | default |  | `18989d2b523f064b366a6d9e609b0b4e05cfe4ef8308312ddb5f8739134d2887` |
| `client/src/components/auth/RegisterDepartmentStep.jsx` | text `.jsx` | 70 | default |  | `e1062b87e00807c9ef6b8ab0b37cf453981108498ecb5859025390bfd6e980a5` |
| `client/src/components/auth/RegisterOrganizationDetailsStep.jsx` | text `.jsx` | 88 | default | org switching | `a6c6677548aa059380ac1b37a5c4c159e08b5d4e0c74ce1128fae7bb1d22854c` |
| `client/src/components/auth/RegisterOrganizationStep.jsx` | text `.jsx` | 106 | default | org switching | `5446c32e60c049ff0ffb6b7579b2996064b7c5a11bfb8cf0a500c1760352a296` |
| `client/src/components/auth/RegisterReviewStep.jsx` | text `.jsx` | 139 | default | org switching | `841e11f3534ec83f7eb5a1e34d352242a5f427e788899d9cb6d20c198ff2bec9` |
| `client/src/components/auth/index.js` | text `.js` | 9 |  |  | `049b9920bbe1a46f8054c7a0747826bfa91b3eac5629a6887a8483d0bef7f7d6` |
| `client/src/components/columns/departmentColumns.js` | text `.js` | 324 | createDepartmentsColumns, createDepartmentMemberColumns, createDepartmentTaskColumns, default |  | `d2ec29db614603a32753af32d340bf25de87733aed684098116898e0a53e6270` |
| `client/src/components/columns/index.js` | text `.js` | 8 |  |  | `d2276f2f596b1e1ce28d8bef8b517466ebae19d7a71ea1327fe2df64770b5c95` |
| `client/src/components/columns/taskColumns.js` | text `.js` | 253 | createTasksColumns, default |  | `de01bc407d9f826ae3052a29b79f0b14a4e315789ab5c51c6edb7d6a62b570a8` |
| `client/src/components/columns/userColumns.js` | text `.js` | 258 | createUsersColumns, createUserTaskColumns, default |  | `40dc6288d904ba3e77f75f7b694000f7cc4c63baa6960d94fa4148ce957f90cb` |
| `client/src/components/common/ErrorBoundary.jsx` | text `.jsx` | 69 | default |  | `7a16f3e8d46e5bdc57707bd2607f3ee305f0da00f449efa6b69a6be9764e8209` |
| `client/src/components/common/RouteError.jsx` | text `.jsx` | 59 | default |  | `4af6e55a95fd09b8c2479de01417fcc87edbb1c429ec1b1b4f369876f8a8fb12` |
| `client/src/components/common/RoutePlaceholder.jsx` | text `.jsx` | 82 | default |  | `0ca2f38752d7a229304708fefe332bd96b45284e9d32f4b09b94b05a06688f89` |
| `client/src/components/common/index.js` | text `.js` | 7 |  |  | `29d8f33453b08d038f21926dba664495f55093a60e3a323c1fa9fabb241602d9` |
| `client/src/components/dashboard/index.js` | text `.js` | 6 | DASHBOARD_COMPONENTS_PHASE |  | `f9198f4e9319419c502374e4f68de85b1c43c414856cf058f9251c94174b2e4d` |
| `client/src/components/department/DepartmentDetailsHeader.jsx` | text `.jsx` | 123 | default |  | `8f0ee9bb9c7ebe4118ff1375ac72c59768f8338a1ebcb7669fc16cd8d5521b42` |
| `client/src/components/department/DepartmentFilter.jsx` | text `.jsx` | 187 | default | org switching | `3dfb62c9c9da81abf21610de4a0d98b6ba2d801df99e17235c87ade25e9830df` |
| `client/src/components/department/DepartmentFormDialog.jsx` | text `.jsx` | 125 | default |  | `f67e1726d8f89c6df0d2db16f14f62f7ef2d066eb23178da775b03e29970b3d4` |
| `client/src/components/department/DepartmentListCard.jsx` | text `.jsx` | 459 | default |  | `b787980094dad1957ca94a7192f7924429d3c584bfdcf4f9fa721ef7047e436f` |
| `client/src/components/department/DepartmentManagerField.jsx` | text `.jsx` | 40 | default |  | `479446198e0b41aa4c8bb0643e196f4a53b6bae821e4f460ef84d473702de4dc` |
| `client/src/components/department/DepartmentMembersTab.jsx` | text `.jsx` | 62 | default | MuiDataGrid | `e8d3262e1940e87cc0f89abbb06c6884b4fade42bd0422d66a70ac3aa85aec83` |
| `client/src/components/department/DepartmentOverviewTab.jsx` | text `.jsx` | 148 | default |  | `5c60c04ab24aed6cef14dca2e7bc5bbea398475648a67d30f7f85710649d0340` |
| `client/src/components/department/DepartmentTasksTab.jsx` | text `.jsx` | 131 | default | MuiDataGrid | `1f1bca1147f56e44479656ae98d0807a294bbb3955372dc17e9f90f18821f07a` |
| `client/src/components/department/DepartmentsGridView.jsx` | text `.jsx` | 114 | default | MuiDataGrid, rowCount | `32e5a455c8dc51367e731a12f02e77dc62f408d3c4affb29672eaac11afd5529` |
| `client/src/components/department/DepartmentsListView.jsx` | text `.jsx` | 121 | default |  | `33fbf09952bad2aea74fa54b5ab8b4501cfc1c17fd2245458eb457662d677ea6` |
| `client/src/components/department/DepartmentsToolbar.jsx` | text `.jsx` | 116 | default |  | `0c4a2c0550425178aca39b567948642e851e43a0453fd7ee664830c82ae051e9` |
| `client/src/components/department/index.js` | text `.js` | 11 |  |  | `6c30afef698886bcb463c1298e55f1d2d454709551c852e7b7434fce80c41cdd` |
| `client/src/components/features/index.js` | text `.js` | 11 | FEATURES_PHASE |  | `f9a475e0497d8669381aec2df3d561ee00df337f8479f09fdce2abd95ea4dc42` |
| `client/src/components/index.js` | text `.js` | 6 | COMPONENTS_PHASE |  | `d2116451208e890b98fa4df5428f77fbe0b62133636af3a789692e86a4280c46` |
| `client/src/components/layout/index.js` | text `.js` | 7 |  |  | `eb44681a3bf206aa8992de554abe48a6cdf31a929246bf0eb0163cbbb78f0008` |
| `client/src/components/layouts/DashboardLayout.jsx` | text `.jsx` | 760 | default | org switching | `185ec943259084f459bc78b18125d0d7d04ec5b6a968044f285cfaa422f39a80` |
| `client/src/components/layouts/PublicLayout.jsx` | text `.jsx` | 242 | default |  | `f5dd559017fe1b442bf0ce7ff784bad4cfb95504ebb118b9e06c1d96bbd531b9` |
| `client/src/components/layouts/RootLayout.jsx` | text `.jsx` | 38 | default |  | `8a9056b679b59ef8bdb4a9ddad49240c5d9b525ee2c6733fec7cd49564d630d1` |
| `client/src/components/layouts/index.js` | text `.js` | 8 |  |  | `d442054268d907a0ee59e48c79c810d6423a9fa28eddf0be10af18ab2b6ff12c` |
| `client/src/components/material/MaterialSelectAutocomplete.jsx` | text `.jsx` | 66 | default |  | `f25b42d76d767bc52f34336cac7728009c4e26d44c1d945fede908dfea7c1fd6` |
| `client/src/components/material/index.js` | text `.js` | 2 |  |  | `17cbb500ab3b8f7bfdc76de61bc6e99f712c35576458f78a14ed9b75f0b735af` |
| `client/src/components/notification/index.js` | text `.js` | 6 | NOTIFICATION_COMPONENTS_PHASE |  | `e931649979103f62bff3e8ee34a78527754aa197a62d92c9ecc0e468dfd6c151` |
| `client/src/components/reusable/CustomIcons.jsx` | text `.jsx` | 29 | MuiAppIconLogo |  | `1c4c4efad85020a1a8698aee6ac8f495bfef1f9b5e75bf79995520a394531961` |
| `client/src/components/reusable/MuiActionColumn.jsx` | text `.jsx` | 141 | default |  | `480656902405d6cd0c5378acc4bdb77f59b897165adcca1a90fee674092a2bb9` |
| `client/src/components/reusable/MuiAvatarStack.jsx` | text `.jsx` | 73 | default |  | `6a4cbff381a034c6d94c886b9c47b7790db2f24354a167c1d1569ce1b2b5e0c4` |
| `client/src/components/reusable/MuiBackdrop.jsx` | text `.jsx` | 53 | default |  | `fc65e8a50241ee509f3cf280e064b6e3b9a5e49f2063c9fa21b875c45baecf6f` |
| `client/src/components/reusable/MuiBadge.jsx` | text `.jsx` | 111 | default |  | `81d1e56fc7000aa5996c1814f41079569aeca44bfd6b36faccf0d6b539848a15` |
| `client/src/components/reusable/MuiBottomNavigation.jsx` | text `.jsx` | 133 | default |  | `6df099e7880ea09c791fa45024e71eb1d2ca4ab8a8a6272211ed89cb8173074a` |
| `client/src/components/reusable/MuiCheckbox.jsx` | text `.jsx` | 83 | default |  | `dbc72c5a10042362ae42e0eba598de62af2c0a4cc91dd9af05e47048686608af` |
| `client/src/components/reusable/MuiChip.jsx` | text `.jsx` | 152 | default |  | `aab543bce123bbe0a690791f148f566a8d33f4f56892fa0c89cc940e5dd7f1f1` |
| `client/src/components/reusable/MuiDataGrid.jsx` | text `.jsx` | 294 | default | MuiDataGrid, rowCount | `6fb779842b5f9d2b40debe199b5c26c74a4968aa3a34c7f37e9c83215e397ef1` |
| `client/src/components/reusable/MuiDataGridToolbar.jsx` | text `.jsx` | 342 | default |  | `cf9be89149d3cfa73e8306504449616cfba7023b9cf7ac88b314c093303980bc` |
| `client/src/components/reusable/MuiDialog.jsx` | text `.jsx` | 120 | default |  | `5585f03a6445c4914cf03f056ae920317a1a921f424a902beb1ed798846e5b31` |
| `client/src/components/reusable/MuiDialogConfirm.jsx` | text `.jsx` | 97 | default |  | `09cfd2c6696664d0a6d9f5b37b19dd8148c1dbe641e83fb3fe4af75b609ad26f` |
| `client/src/components/reusable/MuiEmptyState.jsx` | text `.jsx` | 121 | default |  | `d7f59cac00a76bd7b010a93f5a5a26a9f1eac34f3b36a9d69f168eadd56fe79d` |
| `client/src/components/reusable/MuiFAB.jsx` | text `.jsx` | 123 | default |  | `348bf4bdf5709373c3a3ce98c57af16cc5ec28c8c791fe0438b844e93291689e` |
| `client/src/components/reusable/MuiFileUpload.jsx` | text `.jsx` | 172 | default |  | `508437f07dc79c17209568077321dcfc58c3758330d96f299834e4fc133c76a3` |
| `client/src/components/reusable/MuiFilterButton.jsx` | text `.jsx` | 86 | default |  | `e3393d7236f975e58a833ce1807b18eda075196e2a864f9268c0bbab60e27ee0` |
| `client/src/components/reusable/MuiLoading.jsx` | text `.jsx` | 136 | default |  | `0f4932b321ef54dc060b9c17f5760227179a1b759b4c9e565e0eb55c2c303a35` |
| `client/src/components/reusable/MuiMultiSelect.jsx` | text `.jsx` | 304 | default |  | `bc0046b069f01310636cfd794fbf3bb962ceeddd69bc402fa7b96008d98aa0cd` |
| `client/src/components/reusable/MuiNumberField.jsx` | text `.jsx` | 163 | default |  | `ed47195f9a50a87dabfb615590adfbcb3eae86fe33bdaf22b8665f0a72a826dc` |
| `client/src/components/reusable/MuiPagination.jsx` | text `.jsx` | 52 | default |  | `a560dc95e645fb26785ece81f2d643ba605dfb0beb663b4622134d654bbd5be1` |
| `client/src/components/reusable/MuiProgress.jsx` | text `.jsx` | 139 | default |  | `8c3b312073589438c0cf3783b20f6dfadf55ad37e6fe1ccf7d023f738dffa37f` |
| `client/src/components/reusable/MuiRating.jsx` | text `.jsx` | 111 | default |  | `20271d4c795b840558d74eed4a1b84dd292e3abe6a36d250b24df69ea3b4e02a` |
| `client/src/components/reusable/MuiSearchField.jsx` | text `.jsx` | 164 | default |  | `3be82d0ac2e3c45819e0af4c6140177255b94e020259701ec24f20fe4ef2241d` |
| `client/src/components/reusable/MuiSelectAutocomplete.jsx` | text `.jsx` | 248 | default |  | `d9b13f2b8dd39d8a1db4731d1546ef87d84841b016a0710e225e5bf3a50728d6` |
| `client/src/components/reusable/MuiSlider.jsx` | text `.jsx` | 131 | default |  | `89f6d19e4724790a020751103e96a5afd4caf0bf045b7b06b9be1ca92586a085` |
| `client/src/components/reusable/MuiSpeedDial.jsx` | text `.jsx` | 141 | default |  | `e1f5acc1db2a4709efb576cb286f4a8f2ed9175e223cc0c9c32503b7864bd610` |
| `client/src/components/reusable/MuiStatCard.jsx` | text `.jsx` | 101 | default |  | `98fb1612a6051dc7b87155e9b96cca9484f42356f7ed4a551fae44e0688caee4` |
| `client/src/components/reusable/MuiSwitch.jsx` | text `.jsx` | 85 | default |  | `516315e405bfb5e287cf77bfdf33d7933ba15fd6af670dc27e34baae2bc26549` |
| `client/src/components/reusable/MuiTextField.jsx` | text `.jsx` | 162 | default |  | `4492fa1fa2b7e39287854e4d0c1dce66bbbd44124d75546d16d5e05059657216` |
| `client/src/components/reusable/MuiThemeDropDown.jsx` | text `.jsx` | 186 | default |  | `68d513caf9eaccfa5759feb3d9f5a3fb8a420d51e390ef4ad8205dd67f391b3c` |
| `client/src/components/reusable/MuiTimeline.jsx` | text `.jsx` | 142 | default |  | `2aa7c57b711a8effc6b605556b4dce45f39ebd735eccd57950c446590cca51c7` |
| `client/src/components/reusable/MuiToggleButton.jsx` | text `.jsx` | 65 | default |  | `e72a05678c5c8d4efb6b93d943a28e48d26f3ac71882acb2097f189a422d354d` |
| `client/src/components/reusable/MuiTooltip.jsx` | text `.jsx` | 134 | default |  | `1e5c92e3f4926c68ef47cf5087e4acb3f55e34fc063af8fc06aab461c395fd04` |
| `client/src/components/reusable/MuiViewToggle.jsx` | text `.jsx` | 65 | default |  | `0c99132f557a1e3fd450070751ad67516bfe863ae7e6552860369d56f0b44487` |
| `client/src/components/reusable/index.js` | text `.js` | 56 |  | MuiDataGrid | `96aac6ea3ec7cb84b393063edd1f6ffdc58b38a2787d61c204eeba78c024cacb` |
| `client/src/components/task/TaskActivitiesTab.jsx` | text `.jsx` | 254 | default |  | `5aa3e20c96378f1ebad68c6f5b3e206f551fb9a27404a5bf38e9cb41d1baa6f9` |
| `client/src/components/task/TaskAddActivityDialog.jsx` | text `.jsx` | 219 | default |  | `e231aa675c1dd69d5a70ec06e1d18de6f5ef19a5e485434c6d9e77f39c0c1666` |
| `client/src/components/task/TaskCommentComposer.jsx` | text `.jsx` | 89 | default |  | `5809ccf2419a644dcbc24d412f138162d424fe295583e52505c20ca77c01bf45` |
| `client/src/components/task/TaskCommentThread.jsx` | text `.jsx` | 300 | default |  | `cf53fe723dc41886ba78ef77312a443924b913ab47bfd0adbb3f593043366870` |
| `client/src/components/task/TaskCommentsTab.jsx` | text `.jsx` | 190 | default |  | `058bf8b6a7b421df2a07703ff890f004f34521b7b558190c84c29770f0035769` |
| `client/src/components/task/TaskDetailsHeader.jsx` | text `.jsx` | 256 | default |  | `eedacf9940532a083c115360271858be0ce592f5e5a1737e9c5006f2ed189bb2` |
| `client/src/components/task/TaskDetailsTabs.jsx` | text `.jsx` | 47 | default |  | `ff2719aa433e7fd9506afebcd20d726bf0482020bb17fd3be5154aa47d87c0cb` |
| `client/src/components/task/TaskFileDropzone.jsx` | text `.jsx` | 101 | default |  | `a55aef1c47e7f10e6358a271201dbdcbb8ea3a4871dbed72592bfe92925b0c39` |
| `client/src/components/task/TaskFileGallery.jsx` | text `.jsx` | 196 | default |  | `e47d4f962d85cff1cda22d0a4f66f5787d790a72f7c207696042c72a53d1c2e8` |
| `client/src/components/task/TaskFilesTab.jsx` | text `.jsx` | 224 | default |  | `f89c86f583ea1ad816bd275854ee7aa8577eea15b8ccb4612e288da28b6ac332` |
| `client/src/components/task/TaskFilterDialog.jsx` | text `.jsx` | 358 | default |  | `d743b489133349c545e6ad3e6bfb2d826525d0d7ca8f3f6bb73184dd8fb4b462` |
| `client/src/components/task/TaskFormDialog.jsx` | text `.jsx` | 621 | default |  | `fb64b23facb4e8499dfdce8ab32fca6b330639d04c5a2d962685b1ece48d826d` |
| `client/src/components/task/TaskListCard.jsx` | text `.jsx` | 158 | default |  | `c9940b27c217bdc22c01bb6012cefddf8d471d645a1082fed03e82de08c2fd53` |
| `client/src/components/task/TaskOverviewTab.jsx` | text `.jsx` | 291 | default | MuiDataGrid | `8a160d6ab1730e2f6423dcafd769b8f68400cc3e2d03e48dcf2edc54d038b051` |
| `client/src/components/task/TasksGridView.jsx` | text `.jsx` | 114 | default | MuiDataGrid, rowCount | `53b4e3e09ca8adaa30deb03d523a6ad298a34db3010870dc33bd6a5c10857f56` |
| `client/src/components/task/TasksListView.jsx` | text `.jsx` | 98 | default |  | `4acc62d98d9eee0acde76fbb92c116af394cfaf14c1782af9c6f396aa32243ce` |
| `client/src/components/task/TasksToolbar.jsx` | text `.jsx` | 142 | default |  | `b3db7cfd86bfa855a04fe122da7cd8e8d2d5cbb1872b03d81f8e80ad612cccf0` |
| `client/src/components/task/index.js` | text `.js` | 20 |  |  | `d516de0a1b6fa6714d6d47319db497f34067d5dad1c42ad1cf96673901676ec2` |
| `client/src/components/task/useTaskRealtime.js` | text `.js` | 62 | useTaskRealtime, default |  | `e300ef00a972b4d863b418256815d58eabc2e64cf900346c01bb4ff02aeca71b` |
| `client/src/components/user/UserActivityTab.jsx` | text `.jsx` | 77 | default |  | `123d6cc04aed6d3f44a186fb5b389e5a0d9434f4a732f4fc8d4dc9be694275e9` |
| `client/src/components/user/UserDetailsHeader.jsx` | text `.jsx` | 144 | default |  | `3d0fdc3ca6d8a4c7019ccc70d595e3c854cb5482270140a20ffbb8a0bd2296b2` |
| `client/src/components/user/UserFilter.jsx` | text `.jsx` | 180 | default |  | `f587409b7a81bfcf3610eb8f3e6b0da2a9f00f949e31907c93f7ce1b3b65ca05` |
| `client/src/components/user/UserFormDialog.jsx` | text `.jsx` | 314 | default |  | `600f40f81f1c8a10b4abe6563b77b88835f01ce3479afdb86dbc5042e9d60471` |
| `client/src/components/user/UserListCard.jsx` | text `.jsx` | 144 | default |  | `e641855132de3efc10a66afe1517655f1a7c5dad71cff5bd4cc484700f082414` |
| `client/src/components/user/UserOverviewTab.jsx` | text `.jsx` | 173 | default |  | `67a87a3b689f018c253243fc40d485e20f17cc1e560e21324eb76b39e46e4c57` |
| `client/src/components/user/UserPerformanceTab.jsx` | text `.jsx` | 149 | default |  | `3a6f2546925bf15ba7c48d1f3f8ac9fdcaf902414fbfc395e3dc93bbe5250615` |
| `client/src/components/user/UserTasksTab.jsx` | text `.jsx` | 87 | default | MuiDataGrid | `2938f03ce885e3192588ca04123cf4db03ff9729ee674d0257218716c0c329a9` |
| `client/src/components/user/UsersGridView.jsx` | text `.jsx` | 114 | default | MuiDataGrid, rowCount | `1a33e3a1442d2af9de776396c80e44b49900f6ce5899a0e22f82f8d10e8860f0` |
| `client/src/components/user/UsersListView.jsx` | text `.jsx` | 98 | default |  | `e7c476151970ef5e15fff874c5080e81bf588d4f385aedf2f3a513538a7d685b` |
| `client/src/components/user/UsersToolbar.jsx` | text `.jsx` | 116 | default |  | `24903a29e13a9dfcb4a208d2070bf45c748ccf9c7852a3eaa1787327d42ff22f` |
| `client/src/components/user/index.js` | text `.js` | 12 |  |  | `949c9f05b6b17f44b60fd1e0ef9187c838c1364e39eb246f64371a4e787e5ada` |
| `client/src/components/vendor/VendorSelectAutocomplete.jsx` | text `.jsx` | 64 | default |  | `cf1df615322daf6c701c7e4fc19838b7c15e3a6010073c68bc92552c02ce4b2f` |
| `client/src/components/vendor/index.js` | text `.js` | 2 |  |  | `54f4949e81c9c2e583f8ecaa08abc4800035e3c94197efccee01f28153cfb526` |
| `client/src/hooks/index.js` | text `.js` | 11 |  |  | `31330b58313ab988763b0ef59a3ef4d2e629c6b4b6be2705c984efc807eabba4` |
| `client/src/hooks/useAuth.js` | text `.js` | 140 | useAuth, default | refreshSession | `71b25179925b33ef95704bfcbc7a0872102de00a77ee8217828e69276ff23ddd` |
| `client/src/hooks/useAuthorization.js` | text `.js` | 86 | useAuthorization, default |  | `79ceb10885bd9231f1b801745620dd462ae08618393d981bc69c72d89746f5b4` |
| `client/src/hooks/useDebounce.js` | text `.js` | 32 | useDebounce, default |  | `73be2982b075803b1a294f89e9f93bfeae9e967b41db86e279d7a6660c7a7e29` |
| `client/src/hooks/useResponsive.js` | text `.js` | 52 | default |  | `4f52a5e706bf0fde37094a373226d6befd8ddd3b2a922934fbdb0cd2d77af5e0` |
| `client/src/hooks/useSocket.js` | text `.js` | 69 | default |  | `6dfbe2dc94722920d10f52c352e105b0e2f0defe51b30afde5f9055bdf048b75` |
| `client/src/hooks/useTimezone.js` | text `.js` | 53 | useTimezone, default | preferences | `c98a9d097a9b546aa699747cd9e5ee7ab4949abc0a628cac817a80342c7dc963` |
| `client/src/main.jsx` | text `.jsx` | 35 |  |  | `506af75fa34498b41fd65b0a512bd88fa76969f9e85514bd02a329bb6c4ceaee` |
| `client/src/pages/dashboard/DashboardPage.jsx` | text `.jsx` | 20 | default |  | `f355d1213700a7e23f88a08174112b29814b3ff898190e67b2ea70b39d6df859` |
| `client/src/pages/dashboard/DepartmentDetailsPage.jsx` | text `.jsx` | 238 | default |  | `7d393d05e26c38855799177a56cb3445880b124d33855165d07972d418a5bb8e` |
| `client/src/pages/dashboard/DepartmentsPage.jsx` | text `.jsx` | 615 | default | rowCount | `3c925623aaf486cbe6cf0121a1212e57fe49f8846fc3cfcb52d2b5618012ae74` |
| `client/src/pages/dashboard/Home.jsx` | text `.jsx` | 20 | default |  | `d9b7ad6c56b582ecec9527933863c70b1a74844253c9a586b36f62061457a46f` |
| `client/src/pages/dashboard/MaterialDetailsPage.jsx` | text `.jsx` | 20 | default |  | `708aa5c8c15cdc058ea9ac5642fead0a897b5c7609d8e831a3c3e622d63b0dd7` |
| `client/src/pages/dashboard/MaterialsPage.jsx` | text `.jsx` | 20 | default |  | `9bae42299093dc304d7aa40dc274734d3b875cabd78c4d3935e8eb75ba60e4e2` |
| `client/src/pages/dashboard/NotFound.jsx` | text `.jsx` | 32 | default |  | `1fdfd17bbe0f51996a1559c3684febf74b81e7b02d6c7525944286ef7b89cdd4` |
| `client/src/pages/dashboard/SettingsPage.jsx` | text `.jsx` | 20 | default |  | `15ce3fb66f1378bc41b1490c8abb8c9c161ef25f5f781c9286590b32d93adafa` |
| `client/src/pages/dashboard/TaskDetailsPage.jsx` | text `.jsx` | 397 | default |  | `c4b59f0551f7939a98913dce9fde8ae14e3a643d5e00ef958eb0d349bf7790b5` |
| `client/src/pages/dashboard/TasksPage.jsx` | text `.jsx` | 664 | default | rowCount | `e4f3cf204f67e5d60a0cdaee7a1700125755e8bd53e34e0b5ceced84ae6f6bc3` |
| `client/src/pages/dashboard/UserDetailsPage.jsx` | text `.jsx` | 227 | default |  | `cc92fe5dc46b983a2fdec287a4ad951015cd4e389e7c2b0b7a93793e3b7ff06e` |
| `client/src/pages/dashboard/UsersPage.jsx` | text `.jsx` | 675 | default | rowCount | `96c0aa8490e80d178bfb096c45862aeec5b6a460e5d8ec14a4adccef26bc01c5` |
| `client/src/pages/dashboard/VendorDetailsPage.jsx` | text `.jsx` | 20 | default |  | `75ad63e38ade88977a2f6e0abaad458b6069e18545c69bca7851d70dcb00c33e` |
| `client/src/pages/dashboard/VendorsPage.jsx` | text `.jsx` | 20 | default |  | `545a665cbb03aef285b5d20ca0882da576ed6bac46d467afb7ec8335381f45b9` |
| `client/src/pages/public/ForgotPasswordPage.jsx` | text `.jsx` | 207 | default |  | `0669ab8292e2144074e141845315515cabecf1ad3ae5e1247088829dfb48b545` |
| `client/src/pages/public/LandingPage.jsx` | text `.jsx` | 131 | default | org switching | `fd9929908389b2a2d87cc92fbef70f327164eac638a5caa5f1db7cb383c7c6f6` |
| `client/src/pages/public/LoginPage.jsx` | text `.jsx` | 195 | default |  | `110de5f5170d7bde41c391349298d35270b993031d7392b45ebe5b3c52057a2b` |
| `client/src/pages/public/RegisterPage.jsx` | text `.jsx` | 330 | default | org switching | `860d879f29f0576d26f182fe1c1b49ee748111d20b3035697daf32817345ad7b` |
| `client/src/pages/public/ResetPasswordPage.jsx` | text `.jsx` | 316 | default |  | `b882bf994df92ef7d2c29b1f454208986dad7a794fd14a0d89676ba24ccbcb90` |
| `client/src/pages/public/VerifyEmailPage.jsx` | text `.jsx` | 283 | default |  | `87151ef7e7fe0a54ec9790b6de728ba8e57859a373e9ff8cf5e5268dbfb176e2` |
| `client/src/redux/features/authSlice.js` | text `.js` | 156 | normalizeAuthUser, selectCurrentUser, selectIsAuthenticated, selectSessionChecked, default | preferences | `9311b2823a0a3a96d1a4ed9399d72b9e2da5492ba9a204c34c07564e01a354ea` |
| `client/src/redux/features/index.js` | text `.js` | 19 | REDUX_FEATURES_PHASE |  | `cbdd4850949ff7ce517d3a88494e38897d05911a9c7708a7e39d80e905190311` |
| `client/src/redux/features/notificationBadgeSlice.js` | text `.js` | 41 | selectNotificationUnreadCount, default |  | `1f20dd4e23832b3ad6a29d89d1bf235535499036cba535b18619180913d365ad` |
| `client/src/redux/features/resourceViewSlice.js` | text `.js` | 79 | selectResourceViewState, default |  | `d42871698cb5e5b76d1b64b78b1f0ada2ca5b42e9dd650ee9a4f4a50dcb4d288` |
| `client/src/redux/features/themeSlice.js` | text `.js` | 44 | selectThemeMode, default |  | `2e33a7717e79e6fb287833e7bc1ad3f6c159add51e1d293d30b510652c23836e` |
| `client/src/redux/store/index.js` | text `.js` | 56 | createAppStore, store, default |  | `ad444c722fcee6400dcc398249935fcdb347dfcdb65f803e3209df3e338193b7` |
| `client/src/router/ProtectedDashboardLayout.jsx` | text `.jsx` | 72 | default | refreshSession | `1a3d117a5a4b7dab13d11d5cd94b85edf0a21b022f592b92447f6fb54c645bda` |
| `client/src/router/PublicRouteLayout.jsx` | text `.jsx` | 92 | default | refreshSession | `9ca51ae36b4a2b7ab510aceebd51eaaf6846ee3b50692fca06f896dd70c89a0d` |
| `client/src/router/routes.jsx` | text `.jsx` | 125 | default |  | `7bd4916e45d58e0a95224afa1ab2307ffd99e2027052a3d5623de65638863d7f` |
| `client/src/services/api.js` | text `.js` | 807 | api, default | org switching, preferences | `c1243da06fe5045d775117372274308301847a091bf6f0eeea4a94186c3b7647` |
| `client/src/services/index.js` | text `.js` | 8 |  |  | `735382b74378a8c6de1af515a5c874c03ba4da137bfaec27c83d2e3c086c6469` |
| `client/src/services/socketEvents.js` | text `.js` | 16 | socketEvents, default | socket emit | `e031184c2fb4c199817895d1615ebd5336270ba9472e6cad5ee9436830d83ae9` |
| `client/src/services/socketService.js` | text `.js` | 63 | socketService, default |  | `067ab28f62c7d0a874edf4def3beaffe69cf6b533ca08bc82d6d71a19c89240d` |
| `client/src/theme/AppTheme.jsx` | text `.jsx` | 68 | default |  | `7e7d70b6b528a77953b9f9a678e1f61abdc251c4273ac96c2f17af63865ed8fa` |
| `client/src/theme/customizations/charts.js` | text `.js` | 80 | default |  | `0f01a2181aa2e3476e91fdf6304d85709c8afebe53d912fb01a819bcb865a0f4` |
| `client/src/theme/customizations/dataDisplay.js` | text `.js` | 239 | default |  | `d0443f7c34d053e64a45ac7114883977038edf64d36984165973f07d5105a774` |
| `client/src/theme/customizations/dataGrid.js` | text `.js` | 140 | default | MuiDataGrid | `42f362e02240a081374b00adc3761667082e8f83d3ac27e37b7def34aaed89ef` |
| `client/src/theme/customizations/datePickers.js` | text `.js` | 177 | default |  | `d5bdc520bc7b56cf5dbc81c0837572a7c595d79666e8c2d8bd8d99a0b2164fdc` |
| `client/src/theme/customizations/feedback.js` | text `.js` | 52 | default |  | `899d0fe0d7ecdb7b406043f4498e0bcdc7b040b6bef1e6867e52e2a2796b7f7f` |
| `client/src/theme/customizations/index.js` | text `.js` | 13 |  |  | `1f7ed8be81c5f42c0ffd9db791d2d3d35f4cfeafe70bc1d82271570cb9f93a37` |
| `client/src/theme/customizations/inputs.js` | text `.js` | 479 | default |  | `977fd7408addeb79661e37f774471bfa5eeed52c1bf0ffc384467e023151d690` |
| `client/src/theme/customizations/navigation.js` | text `.js` | 290 | default |  | `789e84a720bb3d0d7b8dd100da7d482da4aaa851cbf9493e66e3d646f08fc1d0` |
| `client/src/theme/customizations/surfaces.js` | text `.js` | 119 | default |  | `e2d54f3a96774ef823918d374b8e3f6d9d8bcc5508f801c80f5ba5f324ea81da` |
| `client/src/theme/themePrimitives.js` | text `.js` | 247 | brand, gray, green, orange, red, colorSchemes, ... |  | `ef3ad9e2ba3b7e264050b79c181f3e57d3260c6517fbcc6f438358c6387bc9e1` |
| `client/src/utils/authorizationHelper.js` | text `.js` | 173 | hasPermission, default |  | `0523815a6f3daea87c5e770e0cae8d5b1c9ff0bc1845ad2a710bc5eaea2e4831` |
| `client/src/utils/authorizationMatrix.json` | text `.json` | 480 |  | org switching | `ea94efc92ed849f8dbdce06fcfd28c35c864c5639d98915edb773908d8082c89` |
| `client/src/utils/cloudinaryUpload.js` | text `.js` | 69 | isCloudinaryConfigured, uploadFileToCloudinary | cloudinary | `7d4b2b68909d08bb8627b71091533bc0a9703853e530295a411d5ac96044f25d` |
| `client/src/utils/constants.js` | text `.js` | 552 | APP_NAME, NODE_ENVS, USER_ROLES, USER_STATUS, DEPARTMENT_STATUS, MATERIAL_STATUS, ... | cloudinary, org switching, socket emit, softDelete/withDeleted | `958d6205d7f81ab57f12ea86821530eb2542789e5f6f642ea80b51340ac484e3` |
| `client/src/utils/dateUtils.js` | text `.js` | 60 | formatDateForDisplay, formatDateTimeForDisplay, default |  | `6d7ea5b3fd4202431be9efdb8e52f5a6d6e0b029e320dfb603d2718fb0e18494` |
| `client/src/utils/errorHandling.js` | text `.js` | 73 | normalizeApiError, toastApiError, default |  | `e998e2929d6015b477456b81bdccf9bf8a8b97f8ce7733465ed30c6046866b16` |
| `client/src/utils/helpers.js` | text `.js` | 136 | hasValue, countActiveFilters, buildPathname, getStoredRoute, isSafeRedirectTarget, capitalizeFirstCharacter, default |  | `d42f85d48a77bb0fd548a11229b20903bbd02ce9fca790c4bd07a0a35760fe63` |
| `client/src/utils/index.js` | text `.js` | 12 |  |  | `bb83fbce79c1cbca8e27b3dcd17cb7748106616b02a0f1c5656b69545903c477` |
| `client/src/utils/validators.js` | text `.js` | 34 | validators, default |  | `d5a29442cb86a7e50701e0ccedaec686ea38f5491d22caa156fb4ab81ad5534f` |
| `client/vite.config.js` | text `.js` | 17 | default |  | `961be46438d66382727539424856f29feacbfac0c3ceecfc454ee82a89cdb29b` |

### Docs (`docs/*`)

| Path | Type | Lines / Size | Exports | Tags | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `docs/phase-1-development-documentation.md` | text `.md` | 385 |  | MuiDataGrid, cloudinary, org switching, req.validated, softDelete/withDeleted | `d37bb8bd2668cc8845b46ddbc8eecdd64e5476481b4ce73244a07138e34ac042` |
| `docs/phase1-3-compliance-report.md` | text `.md` | 112 |  | MuiDataGrid, org switching, preferences, withMongoTransaction | `2a865b6d724773e8333eb6b912af4f93b2ba835091f8815918af9c5c12c50f73` |
| `docs/product-requirements-document-new.md` | text `.md` | 6454 |  | MuiDataGrid, cloudinary, org switching, preferences, req.validated, softDelete/withDeleted | `8c52df573769e8300e31ae380543900d12f4fd66206579f374c3c8b9935749c6` |
| `docs/ui/create_update_department_dialog_screen.png` | binary `.png` | 170618 bytes |  |  | `0d692537e303a372d5a9b12909cdfdd18274fca7cfc1e0077e3e43d5104ecbe4` |
| `docs/ui/create_update_task_dialog_screen.png` | binary `.png` | 184482 bytes |  |  | `672fe483395ddb31bb31de0d82dbf0ea4275318362839c46a06f21372f371d62` |
| `docs/ui/create_update_user_dialog_screen.png` | binary `.png` | 189582 bytes |  |  | `423aa57a9ad17d65172a7fa6a39726aa0199e9db718fff28e55337ee96867de8` |
| `docs/ui/departments_filter_dialog_screen.png` | binary `.png` | 179743 bytes |  |  | `37171bd8d82f8432a69db968ff30bc5edcdb09968e9230e37576f3738960b3df` |
| `docs/ui/departments_grid_view_screen.png` | binary `.png` | 198315 bytes |  |  | `9fec88b3ccc3aa643a9627d180154fbfa5b8a2d729390f0074ca08a0f922a659` |
| `docs/ui/departments_list_view_screen.png` | binary `.png` | 285294 bytes |  |  | `8a6b406c6df280e104770ef555176b6b6dc44bc1c214a79672111caedb716d12` |
| `docs/ui/dept_details_activity_tab_screen.png` | binary `.png` | 214599 bytes |  |  | `7c091ec6a7c2aa6fa2436c9cc24341e1f35699f78dbe726a19a619c9ada74b22` |
| `docs/ui/dept_details_overview_tab_screen.png` | binary `.png` | 206761 bytes |  |  | `a41ebcfa66ca99b6d87ada23d09783e18a5268c17687b0cc8125fdee996f4f60` |
| `docs/ui/dept_details_tasks_tab_screen.png` | binary `.png` | 190856 bytes |  |  | `2b6c048d177ef6b6a918dd1033b8e8ea70044bfe1ad00c6bd1fdbb99e558440a` |
| `docs/ui/dept_details_users_tab_screen.png` | binary `.png` | 223262 bytes |  |  | `9b7138ca36355bddecd0488755f52ac75c526af9041aa4499ee5bfaada069c11` |
| `docs/ui/desktop-dashboard-layout.png` | binary `.png` | 86823 bytes |  |  | `c2a59ff12cb6022eb3602392420f730b8a39be86210da3ee9021432174aae183` |
| `docs/ui/desktop_dashboard_overview_screen.png` | binary `.png` | 296581 bytes |  |  | `af99beba2921590b72ac97d49592b420a34f83284d43255b1b9958369e8804fe` |
| `docs/ui/forgot_password_screen.png` | binary `.png` | 90777 bytes |  |  | `2680c95cc9b34ac7e23eb3c90fc8ac83b0d2676e0cccbd901e027a8ff6f7fc4f` |
| `docs/ui/landing-page.png` | binary `.png` | 459431 bytes |  |  | `285d3c145e79bdea6df71f67e193fb63bcff6c26f63ddce2a53fa9e03ffcfc07` |
| `docs/ui/login_screen_screen.png` | binary `.png` | 104436 bytes |  |  | `74cd7c12b363634e4e09b64b53ed2cb7a573b13d680433c7c93e730c8c466791` |
| `docs/ui/material_details_screen.png` | binary `.png` | 221334 bytes |  |  | `4048332d2cf26be8c726f00ff6ebd074121a48fcc4af420557f5f7e8bb82320b` |
| `docs/ui/materials_grid_view_screen.png` | binary `.png` | 135272 bytes |  |  | `979c3a6803c4118a68743620a25521fadcd642cfc5d7fcaa0220f5606a7ab61a` |
| `docs/ui/mobile-dashboard-layout.png` | binary `.png` | 7405 bytes |  |  | `f7b287b1f977d623e1a100550a586fdfc217f6a2a0b9e567b106414068209d1a` |
| `docs/ui/public_layout_screen.png` | binary `.png` | 20611 bytes |  |  | `6d2f41c9f759658a94f8785eff2f3315d084924bbccfcb459acf95a11239de96` |
| `docs/ui/registration_step_1_screen.png` | binary `.png` | 118166 bytes |  |  | `0163a2ddd65e0eb5b02c0812bef446a2119e89db7b4eb1e36d377c719fe9248b` |
| `docs/ui/registration_step_2_screen.png` | binary `.png` | 106954 bytes |  |  | `0ebb577ed1f2c3eea5b067e1c26f9bb8bab9a8e3e519276c20b89f353e4bd67a` |
| `docs/ui/registration_step_3_screen.png` | binary `.png` | 109944 bytes |  |  | `d397041e71fad315fbd24cd329395e8c74bfccccf70d5c82a0df261406b01efc` |
| `docs/ui/registration_step_4_screen.png` | binary `.png` | 177303 bytes |  |  | `8144dfc3ff4f4c368baf815cf250d17189eae1d7b861f24813d212ce03a86570` |
| `docs/ui/resend_verification_screen.png` | binary `.png` | 77084 bytes |  |  | `2b6cf9295fbbe7f1e278a7cc7c94f8b900e7abf3d375f1d7b5807b1273c8e83f` |
| `docs/ui/reset_link_sent_success_screen.png` | binary `.png` | 75495 bytes |  |  | `4a02b5c1cd27ea9fa7ed8c81bacc488605feff9e12cf30c45308b78820e5b689` |
| `docs/ui/reset_password_error_state_screen.png` | binary `.png` | 110595 bytes |  |  | `6a0ae0b37fef53f0071280e084d1030e44e47548a17c5ecce715ecd1a6ee756a` |
| `docs/ui/reset_password_screen.png` | binary `.png` | 95676 bytes |  |  | `267d2100e97cf962ccb7ed3f8923ad201d395bd8fbfd4c110d119847a6b1e92f` |
| `docs/ui/settings_account_tab_screen.png` | binary `.png` | 146866 bytes |  |  | `22b1260532eff90e2af7493db0b3914845a394e1b245d820adf4fe76f98db556` |
| `docs/ui/settings_profile_tab_screen.png` | binary `.png` | 227714 bytes |  |  | `1b4b61228877afff692b72cac738977a2f9534d9ff192f5ffb10ff010aaab4a8` |
| `docs/ui/task_details_activities_screen.png` | binary `.png` | 222921 bytes |  |  | `38b7ffb8419110d5f832e6a5a7589a6cb5b956af81f086d592f6ebbff095449e` |
| `docs/ui/task_details_attachments_screen.png` | binary `.png` | 240549 bytes |  |  | `69e68f4c4e6f8a4dba775d4a3edc2b2328915ca6151f38669c471197ab4ef632` |
| `docs/ui/task_details_comments_screen.png` | binary `.png` | 247587 bytes |  |  | `08e8d7de44dc5e5311e187656b6c9978b50ab00cca5c8ce4a77631370f0d8ec1` |
| `docs/ui/task_details_overview_screen.png` | binary `.png` | 272859 bytes |  |  | `87d7361ff6c2f3a5a77faee8c9a13cd0cd1a7d600eb8fffae0e47d3c0ed9f2bc` |
| `docs/ui/tasks_filter_dialog_screen.png` | binary `.png` | 156750 bytes |  |  | `98a2da6a5d901edaa6a5482abc9b4be3d3ce5b72d46212d5e88e0c6e3a7a5dfb` |
| `docs/ui/tasks_gird_view_screen.png` | binary `.png` | 199607 bytes |  |  | `81e098cefe0c7f720dcdbcab4dc8e9d61d86582d492d00e3a7d699be1f2b8cb1` |
| `docs/ui/tasks_list_view_screen.png` | binary `.png` | 255582 bytes |  |  | `2c61c4f8900c3b66d42d902bc15b0323d6fe18ba625cd2e2f073c25b28a10b96` |
| `docs/ui/user_details_activity_screen.png` | binary `.png` | 199536 bytes |  |  | `12830d7b69bf7588ec5617df7990ad7cf03fc7bb8e17a7e39500191b32786f7f` |
| `docs/ui/user_details_overview_screen.png` | binary `.png` | 206938 bytes |  |  | `d8e66f1e601ed4be573e6d9df350b0f3dad10681bb6669f136d6444795837ebc` |
| `docs/ui/user_details_performance_screen.png` | binary `.png` | 238270 bytes |  |  | `f5fe60eff5e1e00e60cc6146649ee67ddbefb635eb703cb69eba34a868d728d7` |
| `docs/ui/user_details_tasks_screen.png` | binary `.png` | 215720 bytes |  |  | `55c50ec45fcfa53f373f28bd8049d30a5e267ff9d114fd08045b108b28a9dc34` |
| `docs/ui/users_filter_dialog_screen.png` | binary `.png` | 143907 bytes |  |  | `9c0c5b8062e83b571080bd7f87449977cbe64cd09505861adcf2cba6c291c0a4` |
| `docs/ui/users_grid_view_screen.png` | binary `.png` | 203607 bytes |  |  | `039adc67232e1356370237defa17b78a759c056302370cc6b29d4e9514c3a97e` |
| `docs/ui/users_list_view_screen.png` | binary `.png` | 147549 bytes |  |  | `6487c9d5aab600e983ab8f87471b826dc705e2233d27ee23d033e876d3ecf058` |
| `docs/ui/vendor_details_screen.png` | binary `.png` | 222696 bytes |  |  | `1e71735ba5a8f4acc655f33c1d8b1a7e8d73d94b8494b5ea2ca6f057ec30f0a5` |
| `docs/ui/vendors_grid_view_screen.png` | binary `.png` | 189759 bytes |  |  | `0f44c827e63029cad6826d6f2bbcc7550dbd46ff4970b8307836367144c814e2` |
| `docs/ui/verification_error_state_screen.png` | binary `.png` | 83632 bytes |  |  | `cc084ce2be9c53ef69e76c7b3c62e01cb15017ca31f1d27a58d3d8855cd87345` |
| `docs/ui/verification_loading_state_screen.png` | binary `.png` | 60922 bytes |  |  | `7d39e8324e45584fe089ecad183118602625ea5cbd7089f5d6bd07929da51ab4` |
| `docs/ui/verification_success_state_screen.png` | binary `.png` | 144269 bytes |  |  | `f1590a5bcef1ff1cf0cffbd7bd2449578dd2c3372a6cae400ad14c4532b15643` |

### Kiro Specs/Steering (`.kiro/*`)

| Path | Type | Lines / Size | Exports | Tags | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `.kiro/specs/multi-tenant-task-manager/design.md` | text `.md` | 3250 | socketService, store, persistor, api, useAuth, useAuthorization, ... | MuiDataGrid, cloudinary, org switching, preferences, softDelete/withDeleted | `6f9a9571aaeb80f88f46dd9968b5bf8dbf54eded72b9efdbfb55121297720975` |
| `.kiro/specs/multi-tenant-task-manager/requirements.md` | text `.md` | 1175 |  | MuiDataGrid, cloudinary, org switching, preferences, req.validated, softDelete/withDeleted | `142e4b1a6d4d19b360e2421777328ecbad28f6ef41bc2eff547cba58b084242f` |
| `.kiro/specs/multi-tenant-task-manager/tasks.md` | text `.md` | 1490 |  | MuiDataGrid, cloudinary, org switching, preferences, softDelete/withDeleted | `42b4dc85dc76a5ec1e6356764b4f243ff5a6d30172c83ba7f306f0fbc6e1169a` |
| `.kiro/steering/product.md` | text `.md` | 283 |  | MuiDataGrid, cloudinary, org switching, req.validated, softDelete/withDeleted | `20b4a8b6e65360ef62892784d8eb163bd30a24eb46e35e65bd111b19ffd84c70` |
| `.kiro/steering/structure.md` | text `.md` | 543 |  | MuiDataGrid, cloudinary, org switching, preferences | `df8dc4bcfc5b0003fe9534f7bde1f55beb374ca81b41ddc3613cf1c2c2a715f9` |
| `.kiro/steering/task-execution-protocol.md` | text `.md` | 321 |  | org switching, req.validated, softDelete/withDeleted | `9f329ddb5bd1db06e13a1f707b38f28c8b245283d5ea63fc5168858b4a0ad526` |
| `.kiro/steering/tech.md` | text `.md` | 455 |  | MuiDataGrid, cloudinary, org switching, preferences, req.validated, softDelete/withDeleted | `9462738745881736d2b95d1d87181ba1cfe58b9e6e068e1fb786d4a89371774d` |

