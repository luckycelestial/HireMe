import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Loader2, Calendar, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';
import * as applicationService from '../../api/applicationService';
import CharacterCounter from '../common/CharacterCounter';
import ModalPortal from '../common/ModalPortal';

const COVER_LETTER_MAX = 5000;

const ApplyModal = ({ isOpen, onClose, job, onSuccess }) => {
  const { language } = usePreferences();
  const t = useT(language);
  const [coverLetter, setCoverLetter] = useState('');
  const [expectedSalary, setExpectedSalary] = useState({ min: '', max: '', currency: 'INR' });
  const [availableFrom, setAvailableFrom] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const modalRef = useRef(null);
  const firstFocusRef = useRef(null);

  const resetState = useCallback(() => {
    setCoverLetter('');
    setExpectedSalary({ min: '', max: '', currency: 'INR' });
    setAvailableFrom('');
  }, []);

  const handleClose = useCallback(() => {
    if (submitting) return;
    resetState();
    onClose();
  }, [submitting, resetState, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    firstFocusRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const applicationData = {};
      if (coverLetter.trim()) applicationData.coverLetter = coverLetter.trim();

      if (expectedSalary.min || expectedSalary.max) {
        applicationData.expectedSalary = {
          ...(expectedSalary.min && { min: Number(expectedSalary.min) }),
          ...(expectedSalary.max && { max: Number(expectedSalary.max) }),
          currency: expectedSalary.currency,
        };
      }

      if (availableFrom) applicationData.availableFrom = availableFrom;

      await applicationService.applyToJob(job._id, applicationData);

      toast.success('Application submitted! Employer can contact you directly.');
      resetState();
      onClose();
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const companyName =
    job?.company?.companyName ||
    `${job?.company?.firstName || ''} ${job?.company?.lastName || ''}`.trim();

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
      >
        <div
          className="animate-backdrop-in absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={handleClose}
        />

        <form
          ref={modalRef}
          onSubmit={handleSubmit}
          className="animate-modal-in relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl bg-white shadow-xl dark:bg-slate-800"
        >
          <div className="flex items-start justify-between border-b border-slate-200 p-5 dark:border-slate-700">
            <div className="min-w-0 pr-8">
              <h2
                id="apply-modal-title"
                className="text-lg font-semibold text-slate-900 dark:text-white"
              >
                {job?.title ? `Apply to ${job.title}` : 'Quick Apply'}
              </h2>
              {companyName && (
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  at {companyName}
                </p>
              )}
            </div>
            <button
              ref={firstFocusRef}
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40 dark:hover:bg-slate-700"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Short Note / Experience <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                rows={4}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                maxLength={COVER_LETTER_MAX}
                placeholder="Example: 2 years experience in Coimbatore, ready to join immediately..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />
              <div className="mt-1 flex justify-end">
                <CharacterCounter current={coverLetter.length} max={COVER_LETTER_MAX} />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <IndianRupee className="h-4 w-4 text-slate-400" />
                Expected Monthly Salary (₹) <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Min ₹"
                  value={expectedSalary.min}
                  onChange={(e) => setExpectedSalary((prev) => ({ ...prev, min: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
                <span className="text-slate-400">—</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Max ₹"
                  value={expectedSalary.max}
                  onChange={(e) => setExpectedSalary((prev) => ({ ...prev, max: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <Calendar className="h-4 w-4 text-slate-400" />
                Available to Join From <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="date"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-primary-500 focus:outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 p-5 dark:border-slate-700">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 disabled:opacity-40"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                t('submitApplication')
              )}
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
};

export default ApplyModal;
