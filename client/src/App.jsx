import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

/* Layouts */
import MainLayout from './components/layout/MainLayout';
import CompanyLayout from './components/layout/CompanyLayout';
import CandidateLayout from './components/layout/CandidateLayout';
import AdminLayout from './components/layout/AdminLayout';
import SettingsLayout from './components/layout/SettingsLayout';

/* Route Guards */
import ProtectedRoute from './components/guards/ProtectedRoute';
import GuestOnlyRoute from './components/guards/GuestOnlyRoute';
import CompanyRoute from './components/guards/CompanyRoute';
import CandidateRoute from './components/guards/CandidateRoute';
import AdminRoute from './components/guards/AdminRoute';

/* Common */
import ScrollToTop from './components/common/ScrollToTop';
import Spinner from './components/common/Spinner';

/* Auth Pages */
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

/* Public Pages */
const JobListPage = lazy(() => import('./pages/public/JobListPage'));
const JobDetailPage = lazy(() => import('./pages/public/JobDetailPage'));
const CompanyProfilePage = lazy(() => import('./pages/public/CompanyProfilePage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/public/PrivacyPolicyPage'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

/* Company Pages */
const CompanyDashboard = lazy(() => import('./pages/company/CompanyDashboard'));
const MyJobsPage = lazy(() => import('./pages/company/MyJobsPage'));
const CreateJobPage = lazy(() => import('./pages/company/CreateJobPage'));
const EditJobPage = lazy(() => import('./pages/company/EditJobPage'));
const JobApplicationsPage = lazy(() => import('./pages/company/JobApplicationsPage'));
const CompanyAnalyticsPage = lazy(() => import('./pages/company/CompanyAnalyticsPage'));

/* Candidate Pages */
const MyApplicationsPage = lazy(() => import('./pages/candidate/MyApplicationsPage'));
const SavedJobsPage = lazy(() => import('./pages/candidate/SavedJobsPage'));
const CandidateProfilePage = lazy(() => import('./pages/candidate/CandidateProfilePage'));

/* Settings Pages */
const ProfileSettingsPage = lazy(() => import('./pages/settings/ProfileSettingsPage'));
const AccountSettingsPage = lazy(() => import('./pages/settings/AccountSettingsPage'));

/* Admin Pages */
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageUsersPage = lazy(() => import('./pages/admin/ManageUsersPage'));
const ManageJobsPage = lazy(() => import('./pages/admin/ManageJobsPage'));
const ManageApplicationsPage = lazy(() => import('./pages/admin/ManageApplicationsPage'));
const ManageReportsPage = lazy(() => import('./pages/admin/ManageReportsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));

const PageFallback = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <Spinner size="lg" />
  </div>
);

const App = () => {
  return (
    <>
      <ScrollToTop />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          className:
            '!rounded-xl !shadow-lg !border !border-slate-200 !text-sm dark:!bg-slate-800 dark:!text-white dark:!border-slate-700',
          success: {
            duration: 3000,
            iconTheme: { primary: '#22c55e', secondary: '#fff' },
          },
          error: {
            duration: 5000,
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
        containerStyle={{ top: 16, right: 16 }}
        gutter={8}
      />

      <Suspense fallback={<PageFallback />}>
        <Routes>
        {/* Public routes — guests see About page + blurred teasers only */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<AboutPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        </Route>

        {/* Authenticated-only job discovery & company profiles */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/jobs" element={<JobListPage />} />
            <Route path="/jobs/:slug" element={<JobDetailPage />} />
            <Route path="/company/:id" element={<CompanyProfilePage />} />
          </Route>
        </Route>

        {/* Guest only routes */}
        <Route element={<GuestOnlyRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            {/* Admins use the shared /login page; this path keeps deep links working */}
            <Route path="/admin/login" element={<LoginPage />} />
          </Route>
        </Route>

        {/* Candidate routes */}
        <Route element={<CandidateRoute />}>
          <Route element={<MainLayout />}>
            <Route element={<CandidateLayout />}>
              <Route path="/candidate" element={<Navigate to="/jobs" replace />} />
              <Route path="/candidate/dashboard" element={<Navigate to="/jobs" replace />} />
              <Route path="/candidate/applications" element={<MyApplicationsPage />} />
              <Route path="/candidate/saved-jobs" element={<SavedJobsPage />} />
              <Route path="/candidate/profile" element={<CandidateProfilePage />} />
            </Route>
          </Route>
        </Route>

        {/* Company routes */}
        <Route element={<CompanyRoute />}>
          <Route element={<MainLayout />}>
            <Route element={<CompanyLayout />}>
              <Route path="/company" element={<Navigate to="/company/dashboard" replace />} />
              <Route path="/company/dashboard" element={<CompanyDashboard />} />
              <Route path="/company/jobs" element={<MyJobsPage />} />
              <Route path="/company/jobs/create" element={<CreateJobPage />} />
              <Route path="/company/jobs/:id/edit" element={<EditJobPage />} />
              <Route path="/company/jobs/:id/applications" element={<JobApplicationsPage />} />
              <Route path="/company/applicants" element={<JobApplicationsPage />} />
              <Route path="/company/analytics" element={<CompanyAnalyticsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Admin routes */}
        <Route element={<AdminRoute />}>
          <Route element={<MainLayout />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<ManageUsersPage />} />
              <Route path="/admin/jobs" element={<ManageJobsPage />} />
              <Route path="/admin/applications" element={<ManageApplicationsPage />} />
              <Route path="/admin/moderation" element={<ManageReportsPage />} />
              <Route path="/admin/reports" element={<ManageReportsPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Settings (any authenticated user) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route element={<SettingsLayout />}>
              <Route path="/settings" element={<Navigate to="/settings/account" replace />} />
              <Route path="/settings/profile" element={<ProfileSettingsPage />} />
              <Route path="/settings/account" element={<AccountSettingsPage />} />
              <Route path="/settings/notifications" element={<Navigate to="/settings/account#notifications" replace />} />
            </Route>
          </Route>
        </Route>

        {/* 404 */}
        <Route element={<MainLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </Suspense>
    </>
  );
};

export default App;
