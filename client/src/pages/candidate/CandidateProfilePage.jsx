import { Link } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  FileText,
  ExternalLink,
  Pencil,
  Globe,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { openSignedCv } from '../../api/uploadService';
import { EXPERIENCE_LEVELS } from '../../utils/constants';
import { getInitials } from '../../utils/helpers';

const CandidateProfilePage = () => {
  const { user } = useAuth();

  if (!user) return null;

  const experienceLabel = user.experience
    ? EXPERIENCE_LEVELS.find((l) => l.value === user.experience)?.label || user.experience
    : null;

  const hasDesiredSalary =
    user.desiredSalary &&
    (user.desiredSalary.min != null || user.desiredSalary.max != null);

  const formattedSalary = hasDesiredSalary
    ? `${user.desiredSalary.min != null ? user.desiredSalary.min.toLocaleString() : '0'} - ${
        user.desiredSalary.max != null ? user.desiredSalary.max.toLocaleString() : 'Any'
      } ${user.desiredSalary.currency || 'USD'}`
    : null;

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center gap-4">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={`${user.firstName} ${user.lastName}`}
              className="h-16 w-16 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-lg font-bold text-primary-700 dark:bg-primary-900 dark:text-primary-300">
              {getInitials(user.firstName, user.lastName)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {user.firstName} {user.lastName}
            </h1>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {user.title || 'Add a professional title in settings'}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              {user.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {user.location}
                </span>
              )}
              {experienceLabel && (
                <span className="flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5" />
                  {experienceLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/settings/profile"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700"
        >
          <Pencil className="h-4 w-4" />
          Edit Profile
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Bio & Skills */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              About Me
            </h2>
            {user.bio ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {user.bio}
              </p>
            ) : (
              <p className="text-sm text-slate-400 dark:text-slate-500">
                No bio added yet.{' '}
                <Link to="/settings/profile" className="text-primary-600 hover:underline dark:text-primary-400">
                  Add one now
                </Link>
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              Skills
            </h2>
            {user.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {user.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 dark:bg-primary-950/40 dark:text-primary-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 dark:text-slate-500">
                No skills listed yet.
              </p>
            )}
          </section>
        </div>

        {/* Right: Resume, Salary & Links */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              Resume / CV
            </h2>
            {user.cvUrl ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>CV uploaded</span>
                </div>
                <button
                  type="button"
                  onClick={() => openSignedCv(user.cvUrl)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <FileText className="h-4 w-4" />
                  View CV
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>No CV uploaded yet</span>
                </div>
                <Link
                  to="/settings/profile"
                  className="inline-flex w-full items-center justify-center rounded-lg border border-primary-300 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-950/30 dark:text-primary-300"
                >
                  Upload CV
                </Link>
              </div>
            )}
          </section>

          {formattedSalary && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
              <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
                Desired Salary
              </h2>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {formattedSalary}
              </p>
            </section>
          )}

          {(user.portfolioUrl || user.linkedinUrl || user.githubUrl) && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
              <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
                Links
              </h2>
              <div className="space-y-2 text-sm">
                {user.portfolioUrl && (
                  <a
                    href={user.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-primary-600 hover:underline dark:text-primary-400"
                  >
                    <Globe className="h-4 w-4" />
                    Portfolio
                  </a>
                )}
                {user.linkedinUrl && (
                  <a
                    href={user.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-primary-600 hover:underline dark:text-primary-400"
                  >
                    <ExternalLink className="h-4 w-4" />
                    LinkedIn
                  </a>
                )}
                {user.githubUrl && (
                  <a
                    href={user.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-primary-600 hover:underline dark:text-primary-400"
                  >
                    <ExternalLink className="h-4 w-4" />
                    GitHub
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default CandidateProfilePage;
