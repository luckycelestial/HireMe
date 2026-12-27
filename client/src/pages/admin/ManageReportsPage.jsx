import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Flag, Briefcase, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import * as adminService from '../../api/adminService';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';

const TABS = [
  { key: 'reports', label: 'Job Reports', icon: Flag },
  { key: 'verifications', label: 'Employer Verifications', icon: ShieldCheck },
  { key: 'approvals', label: 'Job Approvals', icon: Briefcase },
];

const ManageReportsPage = () => {
  const [activeTab, setActiveTab] = useState('reports');
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'reports') {
        const res = await adminService.getJobReports({ status: 'open' });
        setReports(res?.data || []);
      } else if (activeTab === 'verifications') {
        const res = await adminService.getCompanyVerifications({ status: 'pending' });
        setVerifications(res?.data || []);
      } else {
        const res = await adminService.getAllJobsAdmin({ limit: 50 });
        setJobs(res?.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to load moderation queue');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleReportAction = async (id, status, deactivateJob = false) => {
    setBusyId(id);
    try {
      await adminService.resolveJobReport(id, { status, deactivateJob });
      setReports((prev) => prev.filter((r) => r._id !== id));
      toast.success(deactivateJob ? 'Report resolved & job deactivated' : `Report ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update report');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerificationAction = async (companyId, status) => {
    setBusyId(companyId);
    try {
      await adminService.reviewCompanyVerification(companyId, { status });
      setVerifications((prev) => prev.filter((c) => c._id !== companyId));
      toast.success(`Company ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update verification');
    } finally {
      setBusyId(null);
    }
  };

  const handleJobApproval = async (jobId, approvalStatus) => {
    setBusyId(jobId);
    try {
      await adminService.reviewJobApproval(jobId, { approvalStatus });
      setJobs((prev) =>
        prev.map((j) =>
          j._id === jobId
            ? { ...j, approvalStatus, ...(approvalStatus === 'rejected' ? { isActive: false } : {}) }
            : j
        )
      );
      toast.success(`Job ${approvalStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update job approval');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Moderation &amp; Trust
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Review job reports, verify employers, and moderate job listings.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-700">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === key
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : activeTab === 'reports' ? (
        reports.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="No open job reports"
            description="All reported job listings have been reviewed."
          />
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <div
                key={report._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {report.job?.title || 'Deleted Job'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    Reason: {report.reason}
                  </p>
                  {report.description && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {report.description}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-400">
                    Reported by {report.reportedBy?.firstName} {report.reportedBy?.lastName} ({report.reportedBy?.email})
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    disabled={busyId === report._id}
                    onClick={() => handleReportAction(report._id, 'resolved', true)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Deactivate Job
                  </button>
                  <button
                    disabled={busyId === report._id}
                    onClick={() => handleReportAction(report._id, 'dismissed', false)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'verifications' ? (
        verifications.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No pending verifications"
            description="No employers are currently waiting for verification review."
          />
        ) : (
          <div className="space-y-3">
            {verifications.map((company) => (
              <div
                key={company._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {company.companyName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {company.email} {company.companyLocation ? `• ${company.companyLocation}` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                    {company.verificationDetails?.gstNumber && (
                      <span>GST: {company.verificationDetails.gstNumber}</span>
                    )}
                    {company.verificationDetails?.registrationNumber && (
                      <span>Reg #: {company.verificationDetails.registrationNumber}</span>
                    )}
                    {company.verificationDetails?.documentUrl && (
                      <a
                        href={company.verificationDetails.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:underline dark:text-primary-400"
                      >
                        View Document
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    disabled={busyId === company._id}
                    onClick={() => handleVerificationAction(company._id, 'verified')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verify
                  </button>
                  <button
                    disabled={busyId === company._id}
                    onClick={() => handleVerificationAction(company._id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs found"
          description="There are no jobs to moderate."
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{job.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {job.company?.companyName} • Status:{' '}
                  <span className="font-medium capitalize">{job.approvalStatus || 'approved'}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  disabled={busyId === job._id || job.approvalStatus === 'approved'}
                  onClick={() => handleJobApproval(job._id, 'approved')}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  disabled={busyId === job._id || job.approvalStatus === 'rejected'}
                  onClick={() => handleJobApproval(job._id, 'rejected')}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageReportsPage;
