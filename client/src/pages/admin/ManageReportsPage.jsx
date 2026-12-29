import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Flag,
  Briefcase,
  CheckCircle2,
  XCircle,
  MessageSquarePlus,
  Building2,
  MapPin,
  Phone,
  Mail,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as adminService from '../../api/adminService';
import { formatDate, formatSalary } from '../../utils/helpers';

const QUEUE_TABS = [
  { key: 'reports', label: 'Reported Jobs', icon: Flag },
  { key: 'verifications', label: 'Unverified Employers', icon: ShieldCheck },
  { key: 'approvals', label: 'Job Approvals', icon: Briefcase },
];

const ManageReportsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(
    QUEUE_TABS.some((t) => t.key === initialTab) ? initialTab : 'reports'
  );
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [pendingJobs, setPendingJobs] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const [requestInfoModal, setRequestInfoModal] = useState(null);
  const [infoNote, setInfoNote] = useState('');

  const loadAllQueues = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsRes, verificationsRes, jobsRes] = await Promise.all([
        adminService.getJobReports({ status: 'open' }),
        adminService.getCompanyVerifications({ status: 'pending' }),
        adminService.getAllJobsAdmin({ approvalStatus: 'pending', limit: 50 }),
      ]);
      setReports(reportsRes?.data || []);
      setVerifications(verificationsRes?.data || []);
      setPendingJobs(jobsRes?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load moderation queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllQueues();
  }, [loadAllQueues]);

  const handleTabSwitch = (key) => {
    setActiveTab(key);
    const next = new URLSearchParams(searchParams);
    next.set('tab', key);
    setSearchParams(next, { replace: true });
  };

  // Actions: Reports
  const handleReportDecision = async (report, action) => {
    setBusyId(report._id);
    try {
      if (action === 'approve') {
        await adminService.resolveJobReport(report._id, {
          status: 'dismissed',
          deactivateJob: false,
          resolutionNote: 'Listing verified as compliant.',
        });
        toast.success('Report dismissed — listing remains active.');
      } else if (action === 'suspend') {
        await adminService.resolveJobReport(report._id, {
          status: 'resolved',
          deactivateJob: true,
          resolutionNote: 'Listing paused/removed after moderation review.',
        });
        toast.success('Listing deactivated & report resolved.');
      }
      setReports((prev) => prev.filter((r) => r._id !== report._id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process report.');
    } finally {
      setBusyId(null);
    }
  };

  // Actions: Verifications
  const handleVerificationDecision = async (company, action) => {
    setBusyId(company._id);
    try {
      if (action === 'approve') {
        await adminService.reviewCompanyVerification(company._id, { status: 'verified' });
        toast.success(`${company.companyName || company.firstName} verified.`);
      } else if (action === 'suspend') {
        await Promise.all([
          adminService.reviewCompanyVerification(company._id, {
            status: 'rejected',
            rejectionReason: 'Account suspended during verification review.',
          }),
          adminService.updateUserStatus(company._id, { isActive: false }),
        ]);
        toast.success('Employer suspended and verification rejected.');
      }
      setVerifications((prev) => prev.filter((c) => c._id !== company._id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update verification.');
    } finally {
      setBusyId(null);
    }
  };

  // Actions: Job Approvals
  const handleJobApprovalDecision = async (job, action) => {
    setBusyId(job._id);
    try {
      if (action === 'approve') {
        await adminService.reviewJobApproval(job._id, { approvalStatus: 'approved' });
        toast.success(`"${job.title}" approved for public listing.`);
      } else if (action === 'suspend') {
        await adminService.reviewJobApproval(job._id, { approvalStatus: 'rejected' });
        if (job.isActive) {
          await adminService.toggleJobActive(job._id);
        }
        toast.success(`"${job.title}" rejected and removed from active listings.`);
      }
      setPendingJobs((prev) => prev.filter((j) => j._id !== job._id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to review job posting.');
    } finally {
      setBusyId(null);
    }
  };

  // Request Info Submit
  const handleRequestInfoSubmit = async (e) => {
    e.preventDefault();
    if (!requestInfoModal || !infoNote.trim()) {
      toast.error('Please enter clarification details.');
      return;
    }

    const { type, item } = requestInfoModal;
    setBusyId(item._id);
    try {
      if (type === 'verification') {
        await adminService.reviewCompanyVerification(item._id, {
          status: 'rejected',
          rejectionReason: infoNote.trim(),
        });
        setVerifications((prev) => prev.filter((c) => c._id !== item._id));
      } else if (type === 'report') {
        await adminService.resolveJobReport(item._id, {
          status: 'resolved',
          deactivateJob: false,
          resolutionNote: infoNote.trim(),
        });
        setReports((prev) => prev.filter((r) => r._id !== item._id));
      } else if (type === 'approval') {
        await adminService.reviewJobApproval(item._id, {
          approvalStatus: 'rejected',
        });
        setPendingJobs((prev) => prev.filter((j) => j._id !== item._id));
      }
      toast.success('Feedback sent and item processed.');
      setRequestInfoModal(null);
      setInfoNote('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send clarification request.');
    } finally {
      setBusyId(null);
    }
  };

  const countFor = {
    reports: reports.length,
    verifications: verifications.length,
    approvals: pendingJobs.length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Moderation Queue
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Action-first review for reported postings, business verifications, and job approvals.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAllQueues}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
          Refresh Queue
        </button>
      </div>

      {/* Tabs with Live Counts */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm">
        {QUEUE_TABS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          const count = countFor[key] || 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleTabSwitch(key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all sm:flex-initial ${
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              <span
                className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : count > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Queue Items */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
          ))}
        </div>
      ) : activeTab === 'reports' ? (
        reports.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="mt-3 text-sm font-bold text-slate-950">No open job reports</h3>
            <p className="mt-1 text-xs text-slate-500">
              All community safety flags have been reviewed.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => {
              const busy = busyId === report._id;
              return (
                <div
                  key={report._id}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
                >
                  {/* Flag Reason Alert Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 bg-rose-50/80 px-5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-rose-800">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>Flag Reason: {report.reason || 'Suspicious listing'}</span>
                    </div>
                    <span className="text-rose-700">
                      Reported {formatDate(report.createdAt)}
                    </span>
                  </div>

                  {/* Side-by-side Context & Decisions */}
                  <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-3">
                    <div className="space-y-2 lg:col-span-2">
                      <h3 className="text-base font-bold text-slate-950">
                        {report.job?.title || 'Job posting unavailable'}
                      </h3>
                      <p className="text-xs font-medium text-slate-600">
                        {report.job?.company?.companyName || 'Employer'} •{' '}
                        {report.job?.location || 'Tamil Nadu'}
                      </p>
                      {report.details && (
                        <div className="mt-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700">
                          <span className="font-semibold text-slate-900">Reporter details: </span>
                          {report.details}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Submitted by:{' '}
                        {report.reportedBy
                          ? `${report.reportedBy.firstName || ''} ${report.reportedBy.lastName || ''} (${report.reportedBy.email})`
                          : 'Platform user'}
                      </p>
                    </div>

                    <div className="flex flex-col justify-center gap-2 border-t border-slate-100 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportDecision(report, 'approve')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve Listing (Dismiss Flag)
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setInfoNote('');
                          setRequestInfoModal({ type: 'report', item: report, title: report.job?.title });
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        Request Info / Add Note
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportDecision(report, 'suspend')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Suspend / Remove Job
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === 'verifications' ? (
        verifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-sm">
            <ShieldCheck className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="mt-3 text-sm font-bold text-slate-950">No pending employer verifications</h3>
            <p className="mt-1 text-xs text-slate-500">
              All employer verification submissions are up to date.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {verifications.map((company) => {
              const busy = busyId === company._id;
              return (
                <div
                  key={company._id}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/80 px-5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-amber-900">
                      <Building2 className="h-4 w-4 text-amber-600" />
                      <span>Awaiting Local Business Verification</span>
                    </div>
                    <span className="text-amber-800">
                      Registered {formatDate(company.createdAt)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-3">
                    <div className="space-y-2.5 lg:col-span-2">
                      <h3 className="text-base font-bold text-slate-950">
                        {company.companyName || `${company.firstName} ${company.lastName}`}
                      </h3>
                      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {company.email}
                        </span>
                        {company.phone && (
                          <span className="tabular-nums inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {company.phone}
                          </span>
                        )}
                        {(company.companyLocation || company.district) && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {company.companyLocation || company.district}
                          </span>
                        )}
                      </div>
                      {company.companyDescription && (
                        <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-600">
                          {company.companyDescription}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col justify-center gap-2 border-t border-slate-100 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleVerificationDecision(company, 'approve')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve & Verify Employer
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setInfoNote('');
                          setRequestInfoModal({
                            type: 'verification',
                            item: company,
                            title: company.companyName || company.email,
                          });
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        Request Info / Reject
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleVerificationDecision(company, 'suspend')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Suspend Account
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : pendingJobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-sm">
          <Briefcase className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 text-sm font-bold text-slate-950">No jobs awaiting approval</h3>
          <p className="mt-1 text-xs text-slate-500">
            All new job listings have been processed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingJobs.map((job) => {
            const busy = busyId === job._id;
            return (
              <div
                key={job._id}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/80 px-5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <Briefcase className="h-4 w-4 text-amber-600" />
                    <span>Pending Pre-Publish Moderation</span>
                  </div>
                  <span className="text-amber-800">Submitted {formatDate(job.createdAt)}</span>
                </div>

                <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-3">
                  <div className="space-y-2 lg:col-span-2">
                    <h3 className="text-base font-bold text-slate-950">{job.title}</h3>
                    <p className="text-xs font-medium text-slate-600">
                      {job.company?.companyName || 'Employer'} •{' '}
                      {job.district || job.location || 'Tamil Nadu'} •{' '}
                      <span className="tabular-nums font-semibold text-slate-800">
                        {formatSalary(job.salary)}
                      </span>
                    </p>
                    {job.description && (
                      <p className="line-clamp-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-600">
                        {job.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col justify-center gap-2 border-t border-slate-100 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJobApprovalDecision(job, 'approve')}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Job
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setInfoNote('');
                        setRequestInfoModal({ type: 'approval', item: job, title: job.title });
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Request Info
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJobApprovalDecision(job, 'suspend')}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject / Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Request Info Modal */}
      {requestInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-950">Request Additional Information</h3>
            <p className="mt-1 text-xs text-slate-500">
              Item: {requestInfoModal.title}
            </p>
            <form onSubmit={handleRequestInfoSubmit} className="mt-4 space-y-4">
              <textarea
                rows={4}
                value={infoNote}
                onChange={(e) => setInfoNote(e.target.value)}
                placeholder="Specify what details or documents are needed..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRequestInfoModal(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!!busyId}
                  className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  Send Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageReportsPage;
