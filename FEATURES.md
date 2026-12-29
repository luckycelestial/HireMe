# HireMe — Complete Feature Documentation & Audit

> **Purpose:** Source-of-truth inventory of **every feature currently implemented** across `server/`, `client/` (Web), and `mobile/` (Expo / React Native), written from direct code inspection so we can decide what to **Keep**, **Modify**, **Fix**, or **Remove** against the product vision.
>
> **Audit Date:** 2026-12-29

---

## 0. Locked-In Product Vision (Round 1)

| Dimension | Decision |
|---|---|
| **Job Seekers** | **Broad local job board** — mix of blue-collar, retail, delivery, factory, office, fresher, and IT/tech jobs |
| **Geography** | **Tamil Nadu first**, expanding across **India** later |
| **Language** | **Tamil-first**, English as an optional toggle |
| **#1 Promise** | **Trust** — verified employers, real salaries, no scams |

---

## 1. Backend Features (`server/`)

**Stack:** Express 5 · MongoDB (Mongoose 9) · JWT + Refresh Token rotation · Google Drive API v3 (primary storage) + legacy Cloudinary + inline DB fallback · Nodemailer · Swagger (`/api-docs`) · Node built-in test runner (`tests/api.test.js`, `tests/storage.test.js`).

### 1.1 Authentication, Accounts & Security
- **Registration & Login** (`POST /api/auth/register`, `POST /api/auth/login`)
  - Roles: `candidate`, `company`, `admin`.
  - Account lockout after **5 failed login attempts** for **30 minutes** (`loginAttempts`, `lockUntil`).
  - Passwords hashed with `bcryptjs` (cost 12); `passwordHistory` prevents reuse on password change.
  - Sends `welcomeEmail` (Nodemailer template).
- **Session & Token Management** (`refresh-token`, `logout`, `logout-all`)
  - Access + rotating refresh tokens stored in MongoDB (`RefreshToken` model).
  - `tokenVersion` invalidates all sessions on password change / logout-all.
- **Password Reset & Change** (`forgot-password`, `reset-password`, `change-password`)
  - Hashed, time-limited reset token delivered via `passwordResetEmail`.
- **Profile & Account Deletion** (`GET /api/auth/me`, `PUT /api/auth/profile`, `DELETE /api/auth/account`)
  - Candidate fields: `title`, `bio`, `skills[]`, `preferredJobTitles[]`, `experience`, `cvUrl`, `portfolioUrl`, `linkedinUrl`, `githubUrl`, `desiredSalary`, `jobPreferences`, `gender`, `maritalStatus`, `age` (min 14), `district`, `city`, `qualification`, `preferredLanguage` (default `'en'`).
  - Company fields: `companyName`, `companyLogo`, `companyWebsite`, `companyLocation`, `companySize`, `companyAbout`, `companyIndustry`, `companyFounded`, `companySocials`, `district`, `city`, `canPostJobs` (default `false`), `adAccessExpiresAt`, `verificationStatus`, `verificationDetails`.
- **Hardening & Observability**
  - Helmet CSP, custom `securityHeaders`, `requestId` tracing, `trust proxy = 1`, strict CORS allowlist (with dev LAN origin support), `10kb` JSON/form body limit, Mongo NoSQL sanitization (`body` & `params`), global + specialized rate limiters (`auth`, `refresh`, `password`, `application`, `search`, `upload`, `sensitiveOp`).
  - `AuditLog` collection with 90-day TTL recording `LOGIN_ATTEMPT`, `REGISTER`, `PASSWORD_CHANGE`, `ACCOUNT_DELETE`, `ROLE_CHANGE`, `USER_STATUS_CHANGE`, `ADMIN_USER_DELETE`, `TOKEN_REFRESH`, `LOGOUT`, `FAILED_AUTH`.
  - Health probe `GET /api/health` (mounted before rate limiter, checks MongoDB connection state).

### 1.2 Job Discovery, Creation & Tamil Nadu Metadata
- **Job Schema (`models/Job.js`)**
  - Core fields: `title`, `titleTa` (auto-translated Tamil title), `slug` (unique auto-generated from title + base36 suffix), `description` (min 50 chars), `requirements`, `responsibilities`, `benefits`, `company`, `location`, `type` (`full-time`, `part-time`, `remote`, `contract`, `internship`, `hybrid`), `department`, `positions`, `deadline`.
  - Salary: `min`, `max`, `currency` (default **`'INR'`**), `period` (`hourly`, `monthly`, `yearly`, default `'monthly'`), `note` (max 140 chars).
  - Local / Blue-collar & Entry-level fields:
    - `district`, `city`, `state` (default `'Tamil Nadu'`), `coordinates` (GeoJSON `2dsphere` auto-populated from `TN_DISTRICT_COORDS`).
    - `category` (11 TN categories: `it-software`, `manufacturing`, `retail-sales`, `delivery-logistics`, `office-admin`, `construction`, `healthcare`, `hospitality`, `education`, `skilled-trades`, `other`).
    - `qualification` (`any`, `below-10th`, `10th`, `12th`, ITI/Diploma/UG/PG, etc.).
    - `isFresherFriendly`, `isUrgent`, `shift` (`day`, `night`, `rotational`, `flexible`), `genderPreference` (`any`, `female`, `male`).
    - `perks`: `foodProvided`, `accommodationProvided`, `pfEsi`, `travelAllowance`.
    - `requireCv` (default `false` — CV is optional unless employer requires it).
    - `contactOptions`: `allowPhone`/`phone`, `allowWhatsapp`/`whatsapp`, `allowEmail`/`email`, `isWalkIn`/`walkInAddress`/`walkInTiming`.
  - Legacy / White-collar fields still present: `skills[]` (now optional, 0–15 items in both model and `createJobValidator`), `experience`, `education` (`none`..`doctorate`).
  - Moderation & metrics: `approvalStatus` (`pending`, `approved`, `rejected` — **currently defaults to `'approved'`**), `rejectionReason`, `reviewedBy`, `reviewedAt`, `reportCount`, `isActive`, `isFeatured`, `views`, `applicationCount`.
- **Job Search & Filtering (`GET /api/jobs`)**
  - Text/regex search across title, description, skills, location (with Tamil Nadu location alias expansion via `tnData.js`).
  - **Bloom Filter fast-path** (`utils/bloomFilter.js`, 60s TTL, invalidated on job create) to short-circuit zero-result queries without hitting MongoDB.
  - Filters: `district`, `city`, `category`, `qualification`, `fresher`, `type`, `experience`, `education`, `salary`, `skill`/`skills` (comma-separated).
  - Sorting: `nearest` (GeoJSON distance + BFS district-hop scoring via `tnGeo.js`), `newest` (featured first), `oldest`, `salary-high`, `salary-low`, `deadline`, `most-applied`, `most-viewed`.
  - Only returns jobs where `approvalStatus` is `'approved'` or `null` (also enforced on `getJobStats`, `getJobBySlug`, and `getSimilarJobs`).
- **Auto Tamil Translation (`utils/translateTamil.js`)**
  - On job creation, if `titleTa` isn't provided, calls Google Translate's unofficial `translate_a/single?client=gtx` endpoint (3.5s timeout) and falls back to a built-in ~40-entry role glossary (`ROLE_GLOSSARY`).
- **Paid Ad Posting Gate (`createJob`)**
  - Employers **cannot post jobs** unless Admin sets `canPostJobs: true` (and `adAccessExpiresAt` is not expired). Returns `403` instructing them to pay Admin and request activation.
- **Metadata API (`routes/metaRoutes.js`)**
  - `GET /api/meta/locations` — auto-seeds all **38 Tamil Nadu districts** and cities into the `Location` MongoDB collection (bilingual `name` + `nameTa`, supports `?q=`).
  - `GET /api/meta/categories` — returns bilingual `TN_JOB_CATEGORIES` and `TN_QUALIFICATIONS`.
- **Job Details, Stats & Similar Jobs**
  - `GET /api/jobs/stats`, `GET /api/jobs/:slug` (increments `views` for non-owners; hides unapproved jobs), `GET /api/jobs/:slug/similar` (skill/type/location overlap), `GET /api/jobs/my-jobs`, `PUT /api/jobs/:id`, `DELETE /api/jobs/:id`, `PATCH /api/jobs/:id/toggle`.

### 1.3 Applications & Hiring Workflow
- **Endpoints (`routes/applicationRoutes.js`)**
  - Candidate: `POST /api/jobs/:jobId/apply`, `GET /api/applications/mine`, `GET /api/applications/mine/stats`, `DELETE /api/applications/:id` (withdraw).
  - Company / Admin: `GET /api/jobs/:jobId/applications`, `GET /api/jobs/:jobId/applications/stats`, `PATCH /api/applications/bulk-status` (company only), `PATCH /api/applications/:id/status`, `PATCH /api/applications/:id/notes` (`internalNotes`, `rating` 1–5).
  - Shared: `GET /api/applications/:id`.
- **Application State Machine (`STATUS_TRANSITIONS`)**
  - `pending → reviewed → shortlisted → interviewed → offered → hired` (or `→ rejected` at any non-terminal step; `hired`, `rejected`, `withdrawn` are terminal).
  - Tracks `statusHistory[]` (`status`, `note`, `changedAt`, `changedBy`).
  - Sends in-app notifications + transactional emails (`applicationReceivedEmail`, `statusUpdateEmail`).
- **Schema quirk found:** `Application.expectedSalary.currency` and `User.desiredSalary.currency` still default to **`'USD'`**, while `Job.salary.currency` defaults to **`'INR'`**.

### 1.4 Saved Jobs (Bookmarks)
- `POST /api/saved-jobs/:jobId` (toggle bookmark), `GET /api/saved-jobs`, `GET /api/saved-jobs/check` (batch status check).

### 1.5 File Storage & Uploads (`routes/uploadRoutes.js`, `services/storage/`)
- **Multi-provider storage via `FileAsset` model:** `google_drive` (primary), `cloudinary` (legacy fallback), `inline_db` (Buffer fallback).
- **Google Drive API v3** supports `service_account` or `oauth` auth, lazy folder hierarchy cached in `DriveFolderCache` (`HireMe/Resumes/candidate_<id>`, `ProfileImages/candidate_<id>`, `CompanyAssets/company_<id>`), soft-delete (`trash` default) vs hard-delete, and safe replacement (uploads new file before trashing old).
- **Magic-byte validation** via `file-type`.
- **Access Control (`GET /api/upload/files/:id`):**
  - Resumes are **private** (never public in Drive); accessible only to the owner, admin, or a company where the candidate has an active (non-withdrawn, non-rejected) application.
  - Avatars & company logos served with `Cache-Control: public, max-age=3600`.
  - Also supports `GET /api/upload/cv/signed-url` for legacy Cloudinary signed URLs and `DELETE /api/upload`.

### 1.6 Notifications & Email
- **In-app notifications** (`routes/notificationRoutes.js`): list (paginated), unread count, mark single read, mark all read, delete single.
- **Transactional emails** (`services/emailService.js`, Nodemailer): `welcomeEmail`, `passwordResetEmail`, `applicationReceivedEmail`, `statusUpdateEmail` — governed by `User.notificationPrefs`.

### 1.7 Trust, Verification & Moderation (Backend)
- **Employer Verification:** `POST /api/users/company/verification` (`verificationValidator`) lets companies submit `gstNumber`, `registrationNumber`, `documentUrl` → sets `verificationStatus: 'pending'`.
- **Job Reporting:** `POST /api/jobs/:id/report` (`reportJobValidator`) lets any logged-in user report a job **once per job** (`unique` index on `{job, reportedBy}`) with reason: `fake-job`, `scam-fee`, `wrong-salary`, `expired`, `inappropriate`, `other`. Increments `Job.reportCount`.
- **Admin Moderation & Oversight (`routes/adminRoutes.js`):**
  - Dashboard & platform analytics (`GET /api/admin/dashboard`, `GET /api/admin/analytics`).
  - Users: list, inspect, activate/deactivate, change role, **toggle paid ad-posting access (`PATCH /api/admin/users/:id/ad-access` with optional `durationDays`)**, cascade delete.
  - Jobs: list, toggle featured, toggle active, **approve/reject (`PATCH /api/admin/jobs/:id/approval`)**, cascade delete.
  - Verifications: list queue (`GET /api/admin/verifications`), verify/reject employer (`PATCH /api/admin/verifications/:companyId`).
  - Reports: list reports (`GET /api/admin/reports`), resolve/dismiss (`PATCH /api/admin/reports/:id`).
  - Applications: platform-wide list (`GET /api/admin/applications`).

### 1.8 User Dashboards & Public Profiles (`routes/userRoutes.js`)
- `GET /api/users/company/:id` (public company profile).
- `GET /api/users/candidate/:id` (company/admin only).
- `GET /api/users/candidate/dashboard`, `GET /api/users/company/dashboard`, `GET /api/users/company/analytics` (hiring funnel, trends, conversion rates).

---

## 2. Web Client Features (`client/`)

**Stack:** React 19 · Vite 8 · Tailwind CSS v4 · React Router v7 (lazy code-splitting + `Suspense`) · Axios (JWT auto-refresh) · `react-hot-toast` · `lucide-react` · `vite-plugin-pwa` (PWA support) · `@fontsource/noto-sans-tamil`.

**Global Shell & UX:**
- Unified App-Shell (`MainLayout`) with role-specific sidebars (`CandidateLayout`, `CompanyLayout`, `AdminSidebar`), collapsible candidate sidebar, `Navbar`, `MobileBottomNav`, `Footer` (shown when no sidebar), `ErrorBoundary`, `ScrollToTop`.
- Theme: `system` / `light` / `dark` persisted in `localStorage` (`jb_theme`). Recently switched to warm **burgundy & cream** palette.
- Language toggle (`en` / `ta`) persisted in `localStorage` (`jb_lang`). **Currently defaults to `'en'`** (not `'ta'`).

### 2.1 Public Pages
- **Landing / About Page (`/` and `/about` → `AboutPage.jsx`)**
  - Renders 7 modular home sections (`components/home/`): `HeroSection`, `CategoryDiscoverySection`, `LocationDiscoverySection`, `FeaturedJobsSection`, `MarketplaceSidesSection`, `TrustAndMissionSection`, `FinalCtaSection`.
  - Loads live stats (`getJobStats`) and 6 newest jobs (`getAllJobs`).
  - *(Note: `HomePage.jsx` still exists on disk as an **unmounted legacy page**.)*
- **Job Search & Listings (`/jobs` → `JobListPage.jsx`)**
  - Search bar (title, skill, location alias e.g. `cbe`/`chn`) + location field.
  - `JobFilters`: district/city, category, qualification, fresher-friendly, job type, experience, education, salary min/max, skills, sort order (`nearest`, `newest`, salary, deadline, etc.).
  - URL-synced shareable filters & pagination.
  - `JobCard`: shows bilingual title (`titleTa` in Tamil mode), salary, urgent/walk-in/fresher/women tags, company verification status, bookmark toggle.
- **Job Detail (`/jobs/:slug` → `JobDetailPage.jsx`)**
  - Full posting details, Tamil `titleTa` when in Tamil mode, perks badges (`Free Food / Meals`, `Room / Accommodation`, `PF / ESI Coverage`, `Travel / Fuel Support`).
  - Direct contact options: **Call HR**, **WhatsApp**, **Walk-in address & timing**.
  - **CV optional badge** (`No CV needed` when `requireCv === false`).
  - **ApplyModal**: optional/required CV, cover letter, expected salary in **`₹` (INR)**, available date.
  - **Report Job Modal**: logged-in users can report a suspicious/fake/scam-fee/wrong-salary/expired job with reason & description.
  - Similar jobs section & save/bookmark button.
- **Company Public Profile (`/company/:id` → `CompanyProfilePage.jsx`)**
  - Company details, verification badge, socials, and active job listings.
- **Static / Info Pages:** `/contact` (`ContactPage`), `/privacy` (`PrivacyPolicyPage`), `*` (`NotFoundPage`).

### 2.2 Auth Pages (`GuestOnlyRoute`)
- `/login` (and `/admin/login` alias), `/register` (candidate or company role), `/forgot-password`, `/reset-password/:token`.

### 2.3 Candidate Portal (`CandidateRoute`)
- `/candidate` & `/candidate/dashboard` **redirect directly to `/jobs`** (`CandidateDashboard.jsx` exists on disk but is **unmounted**).
- **My Applications (`/candidate/applications` → `MyApplicationsPage.jsx`)**: list applications, status tabs, `StatusTimeline`, withdraw, and **signed CV download** via `uploadService.openSignedCv`.
- **Saved Jobs (`/candidate/saved-jobs` → `SavedJobsPage.jsx`)**: manage bookmarked listings.
- **Candidate Profile (`/candidate/profile` → `CandidateProfilePage.jsx`)**: edit bio, title, skills, experience, phone, location, avatar upload, CV upload/remove/signed-view.

### 2.4 Employer / Company Portal (`CompanyRoute`)
- **Dashboard (`/company/dashboard` → `CompanyDashboard.jsx`)**: active jobs, applicant counts, recent activity.
- **My Jobs (`/company/jobs` → `MyJobsPage.jsx`)**: search/filter posted jobs, toggle active/inactive, edit, delete, view applicants.
- **Create Job (`/company/jobs/create` → `CreateJobPage.jsx`)**
  - **Manual Paid Ad Gate:** If `user.canPostJobs` is `false` or `adAccessExpiresAt` is expired, blocks the form and asks employer to pay via UPI/GPay and contact Admin. *(Currently shows hardcoded placeholder phone **`+91 98400 00000`**.)*
  - **`JobForm.jsx`:** English title, optional Tamil `titleTa` (auto-translated if blank), department, district/city/area, job type, description, salary + note, optional skill tags, category, qualification, fresher-friendly, urgent, shift, gender preference, perks, `requireCv`, direct contact options (phone, WhatsApp, email, walk-in).
- **Edit Job (`/company/jobs/:id/edit` → `EditJobPage.jsx`)**: edit existing postings using `JobForm`.
- **Applicants (`/company/jobs/:id/applications` and `/company/applicants` → `JobApplicationsPage.jsx`)**: view applicants, `ApplicationDetailModal`, signed CV download, status transition controls, bulk status updates, internal notes & 1–5 star rating.
- **Analytics (`/company/analytics` → `CompanyAnalyticsPage.jsx`)**: hiring funnel, trends, conversion rates.

### 2.5 Admin Console (`AdminRoute`)
- **Dashboard (`/admin/dashboard` → `AdminDashboard.jsx`)**: platform KPIs, pending verification alert linking to moderation queue.
- **Manage Users (`/admin/users` → `ManageUsersPage.jsx`)**: search/filter by role/verification status, CSV export, activate/deactivate, change role, delete user, **Ad Access modal** (grant/revoke `canPostJobs` + expiry date).
- **Manage Jobs (`/admin/jobs` → `ManageJobsPage.jsx`)**: filter by approval status (`pending`, etc.), verified company badges, toggle featured/active, approve/reject, delete.
- **Moderation Queue (`/admin/moderation` & `/admin/reports` → `ManageReportsPage.jsx`)**: 3 action-first tabs:
  1. **Reported Jobs** (resolve / dismiss)
  2. **Unverified Employers** (verify / reject / suspend)
  3. **Job Approvals** (approve / reject pending jobs)
- **Manage Applications (`/admin/applications` → `ManageApplicationsPage.jsx`)**: platform-wide oversight with signed CV viewing.
- **Analytics (`/admin/analytics` → `AdminAnalyticsPage.jsx`)**: platform-wide charts & stats.

### 2.6 Settings (`ProtectedRoute` → `SettingsLayout`)
- **Profile Settings (`/settings/profile` → `ProfileSettingsPage.jsx`)**:
  - Candidate fields (including `portfolioUrl`, `linkedinUrl`, `githubUrl`, desired salary).
  - Company fields (website, founded, size, industry, socials, logo upload).
  - **Employer Verification submission form** (GST Number, Business Registration #, Document URL).
- **Account Settings (`/settings/account` → `AccountSettingsPage.jsx`)**: password change, notification preferences (merged via `#notifications` anchor), account deletion.
- *(Note: `/settings/notifications` redirects to `/settings/account#notifications`; `NotificationSettingsPage.jsx` is **unmounted**.)*

### 2.7 Notifications
- `NotificationDropdown` & `NotificationItem` in navbar with polling, unread count badge, mark read / mark all read.

### 2.8 Unmounted / Legacy Files Spotted in `client/src/`
- `pages/public/HomePage.jsx` (replaced by `AboutPage.jsx` at `/`)
- `pages/candidate/CandidateDashboard.jsx` (route redirects to `/jobs`)
- `pages/settings/NotificationSettingsPage.jsx` (route redirects to `/settings/account#notifications`)
- `pages/Placeholder.jsx` (unused stub)

---
## 3. Mobile App Features (`mobile/`)

**Stack:** Expo ~58 · React Native 0.88 · Expo Router ~58 · TypeScript · Zustand · TanStack Query v5 · `react-hook-form` + `zod` · Axios · `expo-secure-store` · `expo-location` · `expo-document-picker` · `@expo-google-fonts/noto-sans-tamil`.

**Scope:** **Candidate-only** app (no employer or admin screens on mobile). Uses the same warm **burgundy & cream** palette (`constants/theme.ts`) and a **curved bottom tab bar** with a floating center **Profile** button.

**Language:** Bilingual toggle (`en` / `ta`) persisted in `SecureStore` / `localStorage`. **Currently defaults to `'en'`** (`store/preferences.store.ts`).

### 3.1 Auth Screens (`app/(auth)/`)
- **Login** (`login.tsx`), **Forgot Password** (`forgot-password.tsx`).
- **Register** (`register.tsx`): hardcodes `role: 'candidate'`. Captures name, email, **Tamil Nadu district** (with alias resolution e.g. `cbe`), **qualification chips** (`Below 10th`..`Graduate`), password.
  - **Bug spotted:** qualification value uses `'below_10th'` (underscore) while server expects `'below-10th'` (hyphen).
  - **i18n gap:** auth screens are hardcoded in English.

### 3.2 Tabs (`app/(tabs)/`)
- **Home / Discovery (`index.tsx`):** Search bar with TN location alias suggestions, category/district/qualification filters, quick filter strips, featured/recent job cards (`JobCard`), bookmark toggle, Tamil `titleTa` support, `localizeLocationLabel` for Tamil district/city names.
- **Jobs (`jobs.tsx`):** Full searchable/filterable job list (`district`, `city`, `category`, `qualification`, `fresher`, `urgent`, `walkIn`, `gender`, `type`, `featured`, `sort`, `originDistrict`/`originCity`).
- **Applications (`applications.tsx`):** Candidate's submitted applications with status, company name, and Tamil `titleTa`.
- **Saved (`saved.tsx`):** Bookmarked jobs list.
- **Profile (`profile.tsx`):**
  - Avatar upload & CV upload via `expo-document-picker`.
  - **GPS / Location Picker (`expo-location`):** "Get My Location" button with reverse geocoding (native + browser geolocation fallback), plus manual district/city sheet.
  - Mobile number & preferred roles selector.
- **Settings (`settings.tsx`):** Language toggle (`en` / `ta`), account/logout actions.

### 3.3 Other Screens
- **Job Detail (`app/jobs/[slug].tsx`):**
  - Bilingual job title (`titleTa`), company name + verified badge, walk-in info, CV upload/apply via `expo-document-picker`.
  - Direct contact: **Call HR** and **WhatsApp** buttons.
  - **Quirk spotted:** Mobile checks `contact?.allowPhone !== false` and `allowWhatsapp !== false` (permissive when `undefined`), whereas Web checks strict truthy `allowPhone &&`.
  - **Missing vs Web:** **No Report Job button**, **no perks badges** (food/accommodation/PF-ESI/travel), **no similar jobs** section.
- **Notifications (`app/notifications.tsx`):** In-app notification feed.

---

## 4. Vision Fit & Gap Matrix (For Pruning & Next Steps)

Baseline vision from Round 1:
- **1E:** Broad local job board (all types — blue-collar, retail, delivery, factory, office, fresher, IT/tech)
- **2C:** **Tamil Nadu first → India later**
- **3B:** **Tamil-first**, English toggle
- **4B:** **Trust-first** (verified employers, real salaries, no scams)

### 4.1 Real Bugs & Conflicts Found During Audit

| # | Severity | Issue | Location |
|---|---|---|---|
| 1 | **High** | **Language defaults to English (`'en'`) everywhere** instead of Tamil-first (`'ta'`), and large parts of Web (Employer, Admin, Auth, Settings, ApplyModal) + Mobile Auth are hardcoded in English | `User.js`, `PreferencesContext.jsx`, `preferences.store.ts` |
| 2 | **High** | **New jobs default to `approvalStatus: 'approved'`** — goes live immediately with zero Admin review (weakens Trust-first / anti-scam promise) | `server/models/Job.js` (`approvalStatus` default) |
| 3 | **High** | **Mobile has NO "Report Job" feature** (only Web has it) | `mobile/app/jobs/[slug].tsx` |
| 4 | **Medium** | **Salary currency mismatch:** `Job.salary.currency` defaults to `'INR'`, but `Application.expectedSalary.currency` and `User.desiredSalary.currency` still default to **`'USD'`** | `server/models/Application.js`, `server/models/User.js` |
| 5 | **Medium** | **Qualification enum mismatch:** Mobile sends `'below_10th'`, server expects `'below-10th'` | `mobile/app/(auth)/register.tsx` vs `server/utils/tnData.js` |
| 6 | **Medium** | **Contact privacy mismatch:** Mobile checks `allowPhone !== false` / `allowWhatsapp !== false` vs Web's strict `allowPhone &&` | `mobile/app/jobs/[slug].tsx` vs `JobDetailPage.jsx` |
| 7 | **Low** | **Placeholder Admin phone (`+91 98400 00000`)** inside paid ad-posting gate | `client/src/pages/company/CreateJobPage.jsx` |
| 8 | **Low** | **Hardcoded `'Tamil Nadu'` assumptions** (model default `state`, `metaRoutes.js` filter `{ state: 'Tamil Nadu' }`, `tnData.js`, `tnGeo.js`, `copy`) will need generalizing for India expansion later | `Job.js`, `metaRoutes.js`, `tnData.js`, `tnGeo.js` |
| 9 | **Low** | **Google Translate unofficial `client=gtx` endpoint** used at job-creation time for `titleTa` (can rate-limit / break silently) | `server/utils/translateTamil.js` |
| 10 | **Low** | **Dead / unmounted web files** adding clutter | `HomePage.jsx`, `CandidateDashboard.jsx`, `NotificationSettingsPage.jsx`, `Placeholder.jsx` |

### 4.2 Features Worth Deciding On (Keep vs Trim vs Rethink)

Use this checklist when we continue our product interview:

1. **White-collar / IT leftover fields** — `githubUrl`, `linkedinUrl`, `portfolioUrl`, `education` (`doctorate` / `associate`), `companySocials.twitter/facebook`, `coverLetter`, 6-stage corporate pipeline (`pending → reviewed → shortlisted → interviewed → offered → hired`) vs simpler local-hiring flow (`applied → contacted → hired`).
2. **Account fields on Candidate** — `gender`, `maritalStatus`, `age` (min 14!), `genderPreference` on jobs (e.g. "Women / Sales Girl"). Keep, refine, or remove for legal/privacy safety?
3. **Employer Monetization Gate (`canPostJobs` + manual UPI/GPay + Admin phone)** — Keep manual pay-to-post from day 1, make posting free initially to grow supply, or add online payments?
4. **Trust & Anti-Scam Rules** — Should **unverified** employers be blocked from posting, queued for admin approval (`approvalStatus: 'pending'`), or allowed with an "Unverified" warning badge? Should salary range be **mandatory**?
5. **Direct Contact (Phone / WhatsApp / Walk-in)** — Should phone/WhatsApp be visible to everyone, only logged-in candidates, or only after applying?
6. **File Storage Complexity** — Keep all 3 providers (Google Drive + legacy Cloudinary + inline DB) or simplify to one?
7. **Dual-Purpose Web App** — Currently `/` is a marketing/about landing page (`AboutPage`) while `/jobs` is the job board and mobile is candidate-only. Should Web serve employers/admin primarily, or candidates too?
8. **Application Flow for Non-Resume Users** — `requireCv` already defaults to `false`, which is great for blue-collar/freshers; should Mobile even allow "1-tap apply" or phone-number-only registration?
9. **Multi-Language Depth** — Should job descriptions & employer forms also support Tamil-first UI, or only job titles + navigation/filters?
10. **Theme & Branding** — Keep the temporary **burgundy & cream** palette, refine it, or revert?
11. **Unmounted Web Pages** — Safe to delete `HomePage.jsx`, `CandidateDashboard.jsx`, `NotificationSettingsPage.jsx`, and `Placeholder.jsx`?
12. **India Expansion Readiness** — Keep `Tamil Nadu` hardcoded for now to move fast, or add a `state` selector architecture right now?

### 4.3 Quick Status Summary by Domain

| Domain | Server | Web (`client/`) | Mobile (`mobile/`) |
|---|---|---|---|
| Auth (email/password, reset, lockout) | Full | Full | Candidate-only, English UI |
| Tamil Nadu Districts / Categories / Aliases | Full (38 districts, Geo + Bloom) | Full | Full + GPS location picker |
| Tamil Language (`ta`) | Auto `titleTa` + `preferredLanguage` | Partial (`en` default, ~50 keys + home) | Partial (`en` default, job cards/tabs/profile) |
| Job Posting & Paid Ad Gate | Full | Full (placeholder admin phone) | Not present |
| Job Search & Filters | Full | Full | Full |
| Apply Flow (Optional CV) | Full | Full (`₹` INR) | Full (`DocumentPicker`) |
| Call HR / WhatsApp / Walk-in | Full | Full (strict flag check) | Full (permissive flag check) |
| Employer Verification | Full | Full (Settings + Admin Queue) | Verified badge only |
| Job Approval Workflow | Full (defaults `'approved'`) | Full (Admin) | Hidden if unapproved (server) |
| Job Reporting (Anti-scam) | Full | Full (Detail modal + Admin Queue) | **Missing** |
| Hiring Analytics | Full | Full (Company & Admin) | Not present |
| File Storage (Drive / Cloudinary / DB) | Full | Full (signed CV wired) | Avatar + CV upload |
| Notifications & Email | Full | Full (polling dropdown) | In-app screen |
| Dark Mode | N/A | Full (`system`/`light`/`dark`) | Not present (light cream only) |

---

## 5. Final Locked-In Decisions & Build Plan

All product decisions finalized across Rounds 1–4:

| Area | Decision | Action |
|---|---|---|
| **Vision** | Broad TN local job board → India later, Tamil-first, Trust-first | Baseline for all changes |
| **Job Approval** | Verified employers go live instantly; unverified wait for Admin approval | Set `approvalStatus` in `createJob` based on `req.user.verificationStatus === 'verified' ? 'approved' : 'pending'` |
| **Monetization** | Keep paid ad gate (`canPostJobs` + `adAccessExpiresAt`) + 7-day free temp pass via script | Add `server/scripts/grantFreePass.js` (supports `--all`, `--email`, `--days=7`, `--dry-run`) |
| **Job Visibility & Contact** | Logged-in users only can view full jobs & phone/WhatsApp | Require auth on `GET /api/jobs` (full) & `GET /api/jobs/:slug`; add public `GET /api/jobs/teasers` returning sanitized blurred-card preview fields only (title, titleTa, district, city, category, tags — **no phone/whatsapp/salary/description**) |
| **Guest Web `/`** | Show blurred/locked teaser cards on landing page; clicking prompts Login/Signup | Update `AboutPage` + `FeaturedJobsSection` to fetch `/jobs/teasers` for guests with blur overlay & login CTA |
| **Salary Rule** | Mandatory salary amount **OR** explicit `"As per experience / Interview"` (`salary.negotiable: true` / `salary.type: 'negotiable'`) | Enforce in `createJobValidator`, `updateJobValidator`, `Job.js`, and `JobForm.jsx` |
| **Hiring Pipeline** | Simplified local flow: `applied → contacted → hired` / `not_selected` (plus `withdrawn`) | Add clean simplified status set (keeping legacy DB values mapped gracefully so existing records keep working) |
| **Prune IT/Corporate Extras** | Remove `githubUrl`, `portfolioUrl`, `linkedinUrl`, `coverLetter`, `education: doctorate/associate`, `companySocials.twitter/facebook` | Remove from forms, views, validators, and schemas |
| **Keep TN Local Fields** | Keep `age`, `gender`, `maritalStatus`, `genderPreference` | Preserve untouched |
| **Language** | Prompt for language (`தமிழ் / English`) on signup/login; default `'ta'` before selection; persist `preferredLanguage` | Default `'ta'` in `User.js`, `PreferencesContext.jsx`, `preferences.store.ts`; add language chooser step in Web & Mobile auth flows |
| **Mobile Scope** | Candidate-only for now; parity with Web on Trust & Perks | Add **Report Job** modal + **Perks badges** + strict `allowPhone === true` + fix `'below-10th'` enum + auth gate for job viewing |
| **Currency Defaults** | INR everywhere | Change `Application.expectedSalary.currency` & `User.desiredSalary.currency` defaults from `'USD'` to `'INR'` |
| **Cleanup** | Delete 4 unmounted web pages; keep Drive + legacy Cloudinary fallback | Delete `HomePage.jsx`, `CandidateDashboard.jsx`, `NotificationSettingsPage.jsx`, `Placeholder.jsx` |
| **Theme & Admin Contact** | Keep warm burgundy & cream; move Admin phone/WhatsApp to env vars | Use `VITE_ADMIN_CONTACT_PHONE` / `VITE_ADMIN_WHATSAPP` in `CreateJobPage.jsx` |
| **Auth Evolution** | Phone number + OTP is preferable (keep Email+Password active until SMS provider keys are configured) | Add pluggable OTP backend scaffold + verify with user which SMS provider (`MSG91`, `Firebase`, `Twilio`) they want wired |
