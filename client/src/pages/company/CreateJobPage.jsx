import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Lock, RefreshCw, Phone, Mail, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import * as authService from '../../api/authService';
import * as jobService from '../../api/jobService';
import { hasValidAdAccess } from '../../utils/helpers';
import JobForm from '../../components/jobs/JobForm';

const ADMIN_PHONE = import.meta.env.VITE_ADMIN_CONTACT_PHONE || '';
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_CONTACT_EMAIL || 'support@hiremetn.in';
const ADMIN_WHATSAPP = (import.meta.env.VITE_ADMIN_WHATSAPP || '').replace(/\D/g, '');

const CreateJobPage = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);

  const canPost = hasValidAdAccess(user);
  const isExpired = Boolean(
    user?.canPostJobs && user?.adAccessExpiresAt && new Date(user.adAccessExpiresAt) < new Date(),
  );

  const handleRefreshAccess = async () => {
    setCheckingAccess(true);
    try {
      const res = await authService.getMe();
      const freshUser = res?.data?.user || res?.user;
      if (freshUser) updateUser(freshUser);
      if (hasValidAdAccess(freshUser)) {
        toast.success('Ad posting access is now active!');
      } else {
        toast('Still waiting for Admin activation.', { icon: '⏳' });
      }
    } catch {
      toast.error('Could not check status right now.');
    } finally {
      setCheckingAccess(false);
    }
  };

  const handleCreate = async (data) => {
    setIsLoading(true);
    try {
      await jobService.createJob(data);
      toast.success('Job posted successfully!');
      navigate('/company/jobs');
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Failed to create job');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary-50 p-2.5 dark:bg-primary-950/30">
            <Briefcase className="h-5 w-5 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Post a New Job
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {canPost
                ? 'Fill in the details below to create a new job listing.'
                : 'Complete payment and get Admin activation to publish job ads.'}
            </p>
          </div>
        </div>
      </div>

      {!canPost ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-800/60 dark:bg-amber-950/20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
              <Lock className="h-6 w-6" />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isExpired ? 'Your Ad Posting Plan Expired' : 'Paid Ad Access Required'}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  To post job advertisements on ThiranJobs Tamil Nadu, complete your employer plan payment and share your registered email with Admin to unlock posting in User Settings.
                </p>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-white p-4 text-sm dark:border-amber-800/40 dark:bg-slate-800">
                <p className="font-semibold text-slate-900 dark:text-white">How to activate:</p>
                <ol className="mt-2 space-y-1.5 text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>Pay the employer ad fee via UPI / GPay or contact Admin below.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      Share your registered email (<strong className="text-slate-900 dark:text-white">{user?.email}</strong>) so Admin enables your <strong>Ad Access</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>Tap <strong>Check Status</strong> below to start posting immediately.</span>
                  </li>
                </ol>

                <div className="mt-4 flex flex-wrap gap-2">
                  {ADMIN_PHONE && (
                    <a
                      href={`tel:${ADMIN_PHONE.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call Admin ({ADMIN_PHONE})
                    </a>
                  )}
                  {ADMIN_WHATSAPP && (
                    <a
                      href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(`Hi Admin, please activate Employer Ad Access for ${user?.email || 'my account'}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700"
                    >
                      WhatsApp Admin
                    </a>
                  )}
                  <a
                    href={`mailto:${ADMIN_EMAIL}?subject=Activate%20Employer%20Ad%20Access`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email {ADMIN_EMAIL}
                  </a>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRefreshAccess}
                disabled={checkingAccess}
                className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${checkingAccess ? 'animate-spin' : ''}`} />
                {checkingAccess ? 'Checking...' : "I've Paid — Check Status"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {user?.adPermissions && user.adPermissions.planType !== 'none' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>
                  Active Plan:{' '}
                  {user.adPermissions.maxJobs != null
                    ? `${user.adPermissions.maxJobs} active job(s)`
                    : 'Unlimited jobs'}
                  {' · '}
                  {user.adPermissions.allOverTN
                    ? 'All Over Tamil Nadu'
                    : user.adPermissions.allowedDistricts?.length
                      ? user.adPermissions.allowedDistricts.join(', ')
                      : user.adPermissions.maxDistricts != null
                        ? `${user.adPermissions.maxDistricts} district(s)`
                        : 'Unlimited districts'}
                </span>
              </div>
              {user.adAccessExpiresAt && (
                <span className="font-medium text-emerald-700">
                  Valid until {new Date(user.adAccessExpiresAt).toLocaleDateString('en-IN')}
                </span>
              )}
            </div>
          )}
          <JobForm mode="create" onSubmit={handleCreate} isLoading={isLoading} />
        </>
      )}
    </div>
  );
};

export default CreateJobPage;
