# Post-Implementation Code Audit — Round 2
**Project:** HireMe (MERN Job Portal)  
**Scope:** Independent Read-Only Verification of P0, P1, and P2 Changes  
**Date:** 2026-12-25  

> **Note on Baseline:** No `CODE_AUDIT.md`, `AUDIT.md`, or `audit-report.md` file exists on disk in the repository (`NO_AUDIT_FILE`). Verification below compares the current repository state against the P0, P1, and P2 findings established in the Round 1 audit of this session, using direct source-code inspection and safe read-only test/lint/build execution.

---

## A. Executive Summary

- **Current Overall Condition:** The codebase is meaningfully healthier than Round 1—critical Cloud Run blockers (`trust proxy`, `SIGTERM`/`SIGINT`, `/api/health` DB check), NoSQL query operator guards, `getSignedCvUrl` authorization, broken job-discovery filter contracts, `CandidateProfilePage.jsx`, and `React.lazy` code-splitting are fixed and verified. However, **P1 is only complete at the backend API/schema layer**: none of the new Tamil Nadu discovery, employer verification, job approval, or job-reporting features have frontend UI or API service integrations yet.
- **Improvements Since Round 1:**
  - Main frontend JS bundle dropped from **715.23 kB** to **230.70 kB** (`68.47 kB` gzip) via `React.lazy` + `Suspense`.
  - Automated backend integration suite (`server/tests/api.test.js`) added (`6/6` tests passing).
  - Unified App-Shell layout (`MainLayout`, `CompanyLayout`, `CandidateLayout`, `AdminSidebar`, `Navbar`) resolved employer navigation breaks and `ApplicationDetailModal` crashes.
- **Remaining Critical Risks:**
  1. `createJobValidator` still requires `skills` (`min: 1`) even though `Job.js` made `skills` optional (`default: []`).
  2. All new P1 backend endpoints (`submitCompanyVerification`, `reportJob`, admin `/verifications`, `/approval`, `/reports`) lack `express-validator` schemas (e.g., `documentUrl` accepts non-HTTP/arbitrary strings).
  3. All 6 CV-viewing UI screens link directly to `cvUrl` instead of calling `uploadService.getSignedCvUrl`, leaving `authenticated` Cloudinary CVs unviewable in strict mode.
  4. Zero frontend tests (`0` client test files) and no frontend UI for any P1 Tamil Nadu or moderation feature.
- **Production Readiness:** **Controlled pilot only after fixing `createJobValidator` + P1 input validation + signed-CV client usage**; not ready for public TN launch without the P1 frontend UI.
- **Mobile Readiness:** **Strong (8.5 / 10).** Stateless Bearer JWT + `/api/meta/locations` + `/api/meta/categories` + fixed filter/saved-job contracts are ready for React Native / Expo once `/api/v1` versioning and P1 validator gaps are closed.

### Category Scores (Evidence-Based)

| Category | Score | Justification |
|---|---|---|
| **Architecture** | **8.0 / 10** | Unified App-Shell (`MainLayout`), clean MVC backend, `React.lazy` route splitting, and `tnData.js` master data. |
| **Backend** | **7.5 / 10** | Clean controllers/models and Cloud Run hardening, docked for missing `express-validator` on new P1 routes and `createJobValidator` mismatch. |
| **Frontend** | **6.5 / 10** | Code-splitting and `CandidateProfilePage` implemented, `JobCard` a11y fixed; docked for 6 unused 0-byte files, 0 UI for P1 features, and direct `cvUrl` links. |
| **Security** | **7.5 / 10** | `getSignedCvUrl` 24-hex ObjectId + exact filename check, `trust proxy`, `applicationQueryValidator`; docked for missing URL validation on `documentUrl` and missing `isValidObjectId` on new admin endpoints. |
| **Database** | **8.0 / 10** | Non-destructive schema extensions (`Job`, `User`, `Application`, `JobReport`) preserve legacy docs; `deleteUser` now decrements `applicationCount` (lacks floor guard). |
| **User Experience** | **7.0 / 10** | Company & Candidate App-Shell navigation is cohesive; docked for `HomePage` fabricated stats, `MyApplicationsPage` 9-call count fetch, and missing TN/moderation UI. |
| **Testing** | **4.5 / 10** | Improved from `0` to `6` backend integration tests (`node:test`), but `0` frontend/unit/E2E tests and no coverage for P1 moderation/verification. |
| **Production Readiness** | **7.0 / 10** | `Dockerfile`, `.dockerignore`, `SIGTERM`/`SIGINT`, `trust proxy`, and DB-aware `/api/health` added; needs validator hardening and signed-CV client wiring. |
| **Mobile API Readiness** | **8.5 / 10** | `/api/meta/*` + stateless JWT + fixed filter contracts ready for React Native / Expo; needs `/api/v1` prefix and `approvalStatus` consistency on `/stats` & `/similar`. |

---

## B. Previous Findings Verification

| Original Issue | Priority | Current Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Missing `trust proxy`, `SIGTERM`/`SIGINT`, `/api/health` DB check, `Dockerfile` | **P0** | **VERIFIED FIXED** | `server/index.js:33, 97-109, 358-375`; `server/Dockerfile:1-13`; `server/.dockerignore:1-6` | Ensure Cloud Run injects `PORT=8080` (`config/env.js:6` defaults `5000`). |
| Multi-origin `CORS_ORIGIN` & Multer/CORS `500` errors | **P0** | **VERIFIED FIXED** | `server/index.js:68-89`; `server/middlewares/upload.js:4-8`; `server/middlewares/errorHandler.js:23` | None. |
| NoSQL injection via `req.query` in application/admin filters | **P0** | **VERIFIED FIXED** | `server/validators/applicationValidator.js:9-30`; `server/validators/adminValidator.js:58-63`; `applicationController.js:135`; `adminController.js:522-532` | Extend `jobQueryValidator` for new P1 query params (`district`, `city`, `category`, `qualification`, `fresher`). |
| `getSignedCvUrl` regex IDOR / crash & `deleteFile` crash | **P0** | **VERIFIED FIXED** | `server/controllers/uploadController.js:107-138, 160` | Apply `{24}` ObjectId check to `deleteFile` regex (`line 173`) and validate `publicId` in admin branch (`line 107`). |
| Job Discovery contract mismatches (`skill`/`skills`, multi-select, `stats`, `checkSavedStatus`) | **P0** | **VERIFIED FIXED** | `jobController.js:142-198`; `jobValidator.js:198-231`; `savedJobController.js:14-35, 108-115`; `JobListPage.jsx:30-35, 135-148`; `JobFilters.jsx:138, 206-225`; `SavedJobsPage.jsx:70-108` | None for existing filters. |
| Empty `CandidateProfilePage.jsx` (`<Placeholder />`) | **P1** | **VERIFIED FIXED** | `client/src/pages/candidate/CandidateProfilePage.jsx:1-215`; `client/src/App.jsx:57` | Replace direct `href={user.cvUrl}` (`line 140`) with `getSignedCvUrl`. |
| TN Master Data (`/api/meta/*`) & Schema Extensions | **P1** | **PARTIALLY FIXED** | `server/utils/tnData.js`; `server/routes/metaRoutes.js`; `Job.js`, `User.js`, `Application.js`, `JobReport.js` | **Backend only.** `createJobValidator:61-63` still requires `skills` (`min: 1`); zero frontend UI/services exist. |
| Employer Verification, Job Approval & Job Reports | **P1** | **PARTIALLY FIXED** | `userController.js:520-553`; `jobController.js:641-677`; `adminController.js:879-1085` | **Backend only.** Missing `express-validator` / `isValidObjectId` on new endpoints; zero frontend UI/services. |
| `deleteUser` cascade `applicationCount` drift | **P1** | **PARTIALLY FIXED** | `server/controllers/adminController.js:322-348` | Add negative-count floor guard (`$max`) and Cloudinary asset cleanup. |
| `React.lazy` code-splitting & `JobCard` nested button a11y | **P2** | **VERIFIED FIXED** | `client/src/App.jsx:24-70`; `client/src/components/jobs/JobCard.jsx:71-289`; `vite build` main chunk `230.70 kB` | None. |
| `axiosInstance` `isRedirecting` stuck flag & `AuthContext` `keypress` | **P2** | **VERIFIED FIXED** | `client/src/api/axiosInstance.js:65-69, 128-133`; `client/src/contexts/AuthContext.jsx:46` | None. |
| Automated test suite (`0` tests previously) | **P2** | **PARTIALLY FIXED** | `server/tests/api.test.js` (`6/6` pass); `server/package.json:10` | Add tests for P1 endpoints, `applyToJob`, `STATUS_TRANSITIONS`, and frontend components. |
| `MyApplicationsPage` 9-call fetch, `HomePage` fake stats, 6 empty `0`-byte files | **P2** | **NOT FIXED** | `MyApplicationsPage.jsx:257-278`; `HomePage.jsx:167-169, 383-399`; 6 empty files in `client/src/` | Replace 9-call fetch, return real stats, remove 6 unused 0-byte files. |

---

## C. Regression Audit

| Regression | Severity | File(s) | Affected Workflow | Evidence |
|---|---|---|---|---|
| `createJobValidator` contradicts optional `skills` in `Job.js` | **High** | `server/validators/jobValidator.js:61-63` vs `server/models/Job.js:69-77` | Employer creating a non-IT job without skills | `Job.js` allows `skills: []`, but `createJobValidator` still enforces `notEmpty()` + `isArray({ min: 1 })`, returning `400`. |
| `getJobStats` & `getSimilarJobs` ignore `approvalStatus` | **Medium** | `server/controllers/jobController.js:256, 595` | Public job discovery stats & similar jobs | Both query `{ isActive: true }` without `approvalStatus: { $in: ['approved', null] }`, leaking `pending` jobs into stats/similar lists. |
| `getMyApplications` accepts `sort=-rating` in validator but ignores it | **Low** | `server/validators/applicationValidator.js:27` vs `applicationController.js:139` | Candidate application sorting | `applicationQueryValidator` allows `-rating`, but `getMyApplications` only checks `createdAt` (and strips `rating`). |
| Public pages (`/jobs`, `/about`, `/contact`, `/privacy`) lost `Footer` | **Low** | `client/src/components/layout/MainLayout.jsx:37` | Guest/public footer navigation | `{pathname === '/' && <Footer />}` hides footer on `/about`, `/contact`, `/privacy`, `/jobs`. |

No regressions were found in authentication, refresh-token rotation, role route guards, `CompanyLayout` / `CandidateLayout` / `AdminSidebar` / `SettingsLayout` navigation, `JobCard`, or `JobListPage` existing filters.

---

## D. User Journey Results

### Journey A: Candidate
- **Registration → Login → Profile Completion:** **Working** (`CandidateProfilePage.jsx` implemented; `/settings/profile` works).
- **Resume Upload → Search & Filter Jobs → Save & Apply:** **Partially Working** (existing filters, save, and apply work; TN district/category/qualification/fresher filters and optional-CV apply have **no UI**; `View CV` links directly to `cvUrl` instead of `getSignedCvUrl`).
- **Track Application → Receive Notification:** **Working** (`sort=createdAt` now works; notifications poll every 60s; `MyApplicationsPage` still fires 9 calls for tab counts).

### Journey B: Employer
- **Registration → Login → Company Profile → Post/Edit/Manage Jobs:** **Working** (App-Shell navigation, `EditJobPage` single-job fetch, SPA `navigate()` in `MyJobsPage` all work; `createJobValidator` still requires `skills >= 1` and TN fields/contactOptions have **no UI**).
- **View Applicants → Review Candidate → Update Status → Analytics → Settings:** **Working** (`JobApplicationsPage` direct title load + `ApplicationDetailModal` crash fix verified; company sidebar preserved in `/settings/*`).
- **Submit Company Verification:** **Missing (UI)** (backend `POST /api/users/company/verification` exists, no frontend UI).

### Journey C: Administrator
- **Login → View Users / Jobs / Applications / Analytics:** **Working**.
- **Verify Employer → Approve/Reject Job → Handle Job Report:** **Missing (UI)** (backend endpoints `/api/admin/verifications`, `/api/admin/jobs/:id/approval`, `/api/admin/reports` exist, but `adminService.js` and `pages/admin/*` have zero integration).

---

## E. Frontend/Backend Contract Report

1. **Unwired Backend Endpoints (Backend exists, 0 Frontend usage):**
   - `GET /api/meta/locations` (`server/routes/metaRoutes.js`)
   - `GET /api/meta/categories` (`server/routes/metaRoutes.js`)
   - `POST /api/jobs/:id/report` (`server/routes/jobRoutes.js:41`)
   - `POST /api/users/company/verification` (`server/routes/userRoutes.js:34`)
   - `GET/PATCH /api/admin/verifications*`, `PATCH /api/admin/jobs/:id/approval`, `GET/PATCH /api/admin/reports*` (`server/routes/adminRoutes.js:50-60`)
   - `POST /api/auth/logout-all`, `GET /api/applications/:id`, `GET /api/users/candidate/:id`, `DELETE /api/notifications/:id`
2. **Backend Query Params Ignored by Frontend:** `district`, `city`, `category`, `qualification`, `fresher` in `jobController.js:132-151`.
3. **Validator vs Model Mismatch:** `createJobValidator` (`jobValidator.js:61-63`) requires `skills` (`min: 1`) while `Job.js:69-77` defaults `skills: []`.
4. **Signed CV Mismatch:** `uploadService.getSignedCvUrl` (`uploadService.js:28-31`) is unused; all 6 CV links in `client/src/` use raw `cvUrl`.

---

## F. Database Integrity Report

- **Backward Compatibility:** **Confirmed Safe.** All new fields on `Job` (`district`, `city`, `state`, `category`, `qualification`, `isFresherFriendly`, `requireCv`, `contactOptions`, `approvalStatus` defaulting to `'approved'`, `reportCount`), `User` (`district`, `city`, `qualification`, `preferredLanguage`, `verificationStatus`), and `Application` (`cvUrl` default `''`) are non-destructive and compatible with existing seeded records.
- **Data Integrity Concerns:**
  - `deleteUser` (`adminController.js:339`) and `withdrawApplication` (`applicationController.js:322`) decrement `Job.applicationCount` without a `>= 0` floor guard.
  - `deleteUser` does not delete Cloudinary files (`avatar`, `cvUrl`, `companyLogo`, `verificationDetails.documentUrl`).

---

## G. Security Reassessment

- **Resolved:** `req.query` NoSQL injection on `applicationRoutes` and `adminRoutes`; `getSignedCvUrl` 24-hex ObjectId + exact `cvUrl` check; `trust proxy` for rate limiting behind Cloud Run.
- **Remaining / Newly Introduced:**
  1. **[High] Unvalidated `documentUrl` in `submitCompanyVerification` (`userController.js:534`):** Accepts arbitrary strings (including `javascript:` URIs) with no `express-validator` URL/protocol check.
  2. **[Medium] Missing `express-validator` & `isValidObjectId` on new P1 routes:** `POST /api/jobs/:id/report`, `GET/PATCH /api/admin/verifications*`, `PATCH /api/admin/jobs/:id/approval`, `GET/PATCH /api/admin/reports*` lack `express-validator` middleware (untrimmed/unescaped `rejectionReason`, unvalidated `status` enums, and unguarded `CastError` on `:id`/`:companyId`).
  3. **[Medium] `jobQueryValidator` missing P1 query rules (`jobValidator.js:176-252`):** `district`, `city`, `category`, `qualification`, `fresher`, `hasDeadline` are read in `jobController.js` without validator checks.
  4. **[Low] `deleteFile` regex (`uploadController.js:173`):** Uses `[a-f0-9]+` instead of `[a-f0-9]{24}` (mitigated by `fileOwnerId !== userId` check).

---

## H. Code Quality Report

- **Improved:** `App.jsx` now uses `React.lazy` + `Suspense`; `MainLayout.jsx` eliminates duplicate sidebar mounts across layouts.
- **Remaining Debt:**
  - **6 empty `0`-byte files** remain in `client/src/` (`ApplicationCard.jsx`, `ApplicationStatusSelect.jsx`, `ApplicationTable.jsx`, `JobList.jsx`, `SimilarJobs.jsx`, `pages/NotFoundPage.jsx`) plus `server/validators/userValidator.js`.
  - **Monolithic pages (>400 lines):** `ManageUsersPage.jsx` (784), `ApplyModal.jsx` (721), `MyApplicationsPage.jsx` (672), `AdminAnalyticsPage.jsx` (574), `CandidateDashboard.jsx` (570), `ManageJobsPage.jsx` (535), `HomePage.jsx` (515).
  - **Duplicate/N+1 frontend logic:** `MyApplicationsPage.jsx:257-278` (9 API calls for status counts); `HomePage.jsx:167-169, 383-399` (fabricated stats).

---

## I. Testing Results

| Check | Command | Executed | Result | Details |
|---|---|---|---|---|
| **Backend Integration Tests** | `cd server && npm test` | Yes | **PASSED (6/6)** | `health` (`200`, `connected`), `meta/locations` (`38` districts), `meta/categories` (`11` categories, `9` qualifications), `jobs` multi-select filter, auth refresh rotation + RBAC/IDOR guards, missing job apps (`404`). |
| **Frontend ESLint** | `cd client && npm run lint` | Yes | **PASSED (0 errors)** | `eslint .` exited with code `0`. |
| **Frontend Production Build** | `cd client && npm run build` | Yes | **PASSED (744ms)** | `vite build` succeeded; main chunk `230.70 kB` (`68.47 kB` gzip). |
| **Frontend Unit / E2E Tests** | — | No (`0` files) | **MISSING** | No Vitest/Jest/Playwright tests exist in `client/`. |

---

## J. Production Readiness

- **Verdict:** Ready for **backend staging/Cloud Run deployment** (`Dockerfile`, `.dockerignore`, `trust proxy`, `SIGTERM`/`SIGINT`, DB-aware `/api/health`, multi-origin `CORS_ORIGIN`).
- **Remaining Blockers Before Public Launch:**
  1. Fix `createJobValidator` (`skills` optional) and add `express-validator` rules to all P1 endpoints (`submitCompanyVerification`, `reportJob`, `admin` moderation, `jobQueryValidator`).
  2. Wire `uploadService.getSignedCvUrl` into all 6 CV-viewing screens.
  3. Build the frontend UI for Tamil Nadu discovery, employer contact options, employer verification, job approval, and job reporting.

---

## K. Mobile Backend Readiness

- **Verdict:** **Yes — the same Express API can serve both React Web and React Native / Expo.**
- **What's Ready:** Stateless Bearer JWT + refresh rotation, `/api/meta/locations` & `/api/meta/categories`, multipart uploads, and fixed job-filter/saved-job contracts.
- **Required Before Mobile Dev Starts:**
  1. Add `/api/v1` route prefixing (keeping `/api` alias for web).
  2. Fix `createJobValidator` (`skills` optional) and add `express-validator` to P1 endpoints.
  3. Add `approvalStatus: { $in: ['approved', null] }` to `getJobStats` and `getSimilarJobs`.

---

## L. Newly Discovered Issues

1. **[High] `createJobValidator` blocks skill-less TN local jobs (`server/validators/jobValidator.js:61-63`)** — contradicts `Job.js:69-77`.
2. **[High] `submitCompanyVerification` accepts arbitrary/unsafe `documentUrl` (`server/controllers/userController.js:534`)** — lacks URL/protocol validation.
3. **[Medium] New P1 admin/report/job-query endpoints lack `express-validator` & `isValidObjectId`** (`adminRoutes.js`, `jobRoutes.js`, `jobValidator.js`).
4. **[Medium] `getJobStats` and `getSimilarJobs` leak `pending` jobs (`server/controllers/jobController.js:256, 595`)**.
5. **[Medium] `uploadService.getSignedCvUrl` is dead code in `client/src/`** while 6 UI files link directly to `cvUrl`.
6. **[Low] `Footer` hidden on `/about`, `/contact`, `/privacy`, `/jobs` (`MainLayout.jsx:37`)**.

---

## M. Remaining Development Roadmap

### P0: Must Fix Immediately
1. **Align `createJobValidator` & P1 Input Validators**
   - *Files:* `server/validators/jobValidator.js`, `server/validators/userValidator.js`, `server/validators/adminValidator.js`, `server/routes/jobRoutes.js`, `server/routes/userRoutes.js`, `server/routes/adminRoutes.js`.
   - *Solution:* Make `skills` optional (`0–15`) in `createJobValidator`/`updateJobValidator`; validate `district`, `city`, `category`, `qualification`, `fresher`, `hasDeadline` in `jobQueryValidator`; validate `documentUrl` (`isURL({ protocols: ['http', 'https'] })`) in `userValidator.js`; add `express-validator` + `isMongoId` to `reportJob` and all new admin moderation routes.
   - *Acceptance:* Non-IT job without skills creates (`201`); invalid `documentUrl` or `:id` returns `400`. *Risk:* Low.
2. **Filter `approvalStatus` in `getJobStats` & `getSimilarJobs`**
   - *Files:* `server/controllers/jobController.js:256, 595`.
   - *Solution:* Add `approvalStatus: { $in: ['approved', null] }` to both match conditions.
   - *Acceptance:* Pending/rejected jobs never appear in stats or similar jobs. *Risk:* Low.

### P1: Must Fix Before Onboarding Real Users
1. **Wire Signed CV Access Across Frontend (`getSignedCvUrl`)**
   - *Files:* `CandidateProfilePage.jsx`, `MyApplicationsPage.jsx`, `ProfileSettingsPage.jsx`, `ApplicationDetailModal.jsx`, `ManageApplicationsPage.jsx`, `JobApplicationsPage.jsx`.
   - *Solution:* Extract `publicId` from `cvUrl` and fetch a 1-hour signed URL via `uploadService.getSignedCvUrl` on click.
   - *Acceptance:* Authenticated Cloudinary CVs open cleanly for owners, active employers, and admins. *Risk:* Low.
2. **Build Frontend UI for P1 Tamil Nadu & Moderation Features**
   - *Files:* `client/src/api/*`, `HomePage.jsx`, `JobFilters.jsx`, `JobListPage.jsx`, `JobForm.jsx`, `JobDetailPage.jsx`, `ApplyModal.jsx`, `ProfileSettingsPage.jsx`, `pages/admin/*`, `AdminSidebar.jsx`.
   - *Solution:* Integrate `/api/meta/*` districts/categories/qualifications, TN filters, `INR` currency, `contactOptions` (Call/WhatsApp/Walk-in), optional CV in `ApplyModal`, `ReportJobModal`, employer verification submission, and Admin Verification / Job Approval / Reports queues.
   - *Acceptance:* Full end-to-end TN discovery, reporting, verification, and moderation in web UI. *Risk:* Medium.

### P2: Important Quality Improvements
1. **Eliminate `MyApplicationsPage` 9-Call Fetch & `HomePage` Fabricated Stats** (`MyApplicationsPage.jsx`, `HomePage.jsx`, `applicationController.js`).
2. **Remove 7 Unused `0`-Byte Files** (`client/src/` 6 files + `server/validators/userValidator.js` if unused).
3. **Add `>= 0` Floor Guard on `applicationCount` & Cloudinary Cleanup on `deleteUser`** (`adminController.js`, `applicationController.js`).
4. **Restore `Footer` on Public Non-App Pages** (`/about`, `/contact`, `/privacy`, `/jobs` for guests in `MainLayout.jsx`).
5. **Expand Test Coverage** (P1 moderation/verification tests in `server/tests/` + Vitest component tests in `client/`).

### P3: Future Expansion & Mobile App Preparation
1. **API Versioning (`/api/v1`)** in `server/index.js` before starting Expo development.
2. **React Native / Expo Mobile App** sharing `/api/v1/*` with `expo-secure-store`.
3. **Tamil (`ta`) UI Localization** leveraging `/api/meta/*` bilingual labels.

---

## N. Final Verdict

1. **Are P0, P1, and P2 genuinely complete?**
   - **P0:** **Yes** (all critical security, Cloud Run, and existing filter/saved-job contract bugs are fixed).
   - **P1:** **Backend only.** Schemas, `/api/meta/*`, verification, approval, and reporting APIs exist, but **zero** P1 frontend UI exists and `createJobValidator` still blocks skill-less jobs.
   - **P2:** **Partially** (`React.lazy` and `6` backend integration tests are done; `MyApplicationsPage` 9-call fetch, `HomePage` fake stats, and `0`-byte files remain).
2. **What percentage of previous findings are verified fixed?**
   - Out of the **13** tracked P0/P1/P2 finding groups in Section B: **7 Verified Fixed (53.8%)**, **4 Partially Fixed (30.8%)**, **2 Not Fixed (15.4%)**.
3. **Are there any regressions?**
   - **Yes, 1 High regression:** `createJobValidator` still requires `skills` (`min: 1`) while `Job.js` made `skills` optional, plus `getJobStats`/`getSimilarJobs` omit `approvalStatus` and `MainLayout` hides `Footer` on `/about`/`/contact`/`/privacy`.
4. **Is the application ready for a controlled real-user pilot?**
   - **Not yet.** Fix `createJobValidator`, P1 endpoint validation (`documentUrl` & `isValidObjectId`), and `getSignedCvUrl` in the frontend first.
5. **What must be done before public launch?**
   - Complete the P1 frontend UI (TN district/category filters, employer verification, job approval queue, job reporting, Call/WhatsApp/Walk-in contact options) and add tests for P1 flows.
6. **Is the current architecture good enough to continue?**
   - **Yes.** The MERN MVC backend and unified React App-Shell are clean, modular, and well-suited for extension.
7. **Should we start P3?**
   - **No.** Complete P0 validator fixes and P1 frontend UI first.
8. **When should we begin the React Native / Expo application?**
   - Immediately **after** finishing the P0 validator fixes, `/api/v1` route prefixing, and verifying P1 moderation/TN endpoints end-to-end.
