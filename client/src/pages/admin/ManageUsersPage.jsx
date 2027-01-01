import { Fragment, useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Users,
  Download,
  MoreVertical,
  Eye,
  ShieldCheck,
  UserCog,
  UserCheck,
  UserX,
  Trash2,
  Megaphone,
  X,
  Mail,
  MapPin,
  Calendar,
  Briefcase,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as adminService from '../../api/adminService';
import Pagination from '../../components/common/Pagination';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, getInitials } from '../../utils/helpers';
import { TN_ALL_DISTRICTS } from '../../utils/locationAliases';

const PLAN_PRESETS = [
  {
    key: 'd15',
    label: '1 Job • 1 District (15d)',
    planType: 'district',
    days: 15,
    maxJobs: '1',
    maxDistricts: '1',
    allOverTN: false,
  },
  {
    key: 'd30',
    label: '1 Job • 1 District (30d)',
    planType: 'district',
    days: 30,
    maxJobs: '1',
    maxDistricts: '1',
    allOverTN: false,
  },
  {
    key: 'tn7',
    label: 'All Over TN (7d)',
    planType: 'all-tn',
    days: 7,
    maxJobs: '1',
    maxDistricts: '39',
    allOverTN: true,
  },
  {
    key: 'tn15',
    label: 'All Over TN (15d)',
    planType: 'all-tn',
    days: 15,
    maxJobs: '1',
    maxDistricts: '39',
    allOverTN: true,
  },
  {
    key: 'tn30',
    label: 'All Over TN (30d)',
    planType: 'all-tn',
    days: 30,
    maxJobs: '1',
    maxDistricts: '39',
    allOverTN: true,
  },
];

const formatPlanSummary = (u) => {
  if (!u?.canPostJobs) return null;
  const p = u.adPermissions || {};
  const jobsLabel =
    p.maxJobs != null
      ? `${p.maxJobs} job${p.maxJobs === 1 ? '' : 's'}`
      : '∞ jobs';
  const distLabel = p.allOverTN
    ? 'All TN'
    : p.allowedDistricts?.length
      ? `${p.allowedDistricts.length} dist`
      : p.maxDistricts != null
        ? `${p.maxDistricts} dist`
        : '∞ dist';
  return `${jobsLabel} · ${distLabel}`;
};

const USER_TABS = [
  { key: 'all', label: 'All Users' },
  { key: 'candidate', label: 'Candidates' },
  { key: 'company', label: 'Companies' },
  { key: 'admin', label: 'Admins' },
  { key: 'suspended', label: 'Suspended' },
];

const VERIFICATION_OPTIONS = [
  { value: '', label: 'All Verification' },
  { value: 'verified', label: 'Verified' },
  { value: 'pending', label: 'Pending Review' },
  { value: 'unverified', label: 'Unverified' },
  { value: 'rejected', label: 'Rejected' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'name-asc', label: 'Name (A-Z)' },
  { value: 'name-desc', label: 'Name (Z-A)' },
];

const ROLE_BADGE_CLASSES = {
  admin: 'text-[#9E1B24]',
  company: 'text-[#523324]',
  candidate: 'text-[#25643E]',
};

const ROLE_LABELS = {
  admin: 'Admin',
  company: 'Company',
  candidate: 'Candidate',
};

const VERIFICATION_BADGES = {
  verified: {
    label: 'Verified',
    cls: 'text-[#25643E]',
  },
  pending: {
    label: 'Pending',
    cls: 'text-[#8A5A19]',
  },
  rejected: {
    label: 'Rejected',
    cls: 'text-[#9E1B24]',
  },
  unverified: {
    label: 'Unverified',
    cls: 'text-[#7D5E4C]',
  },
};

const formatContact = (u) => {
  if (u?.email && !u.email.endsWith('.local')) return u.email;
  return u?.phone || u?.email || '';
};

const escapeCsv = (value) => {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const ActionsDropdown = ({ user, isSelf, onAction }) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        btnRef.current &&
        !btnRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const close = () => setOpen(false);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  const toggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setCoords({
        top: Math.min(rect.bottom + 4, window.innerHeight - 250),
        left: Math.max(8, rect.right - 196),
      });
    }
    setOpen((prev) => !prev);
  };

  const trigger = (type) => {
    setOpen(false);
    onAction(type, user);
  };

  return (
    <div className="inline-block">
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label={`Actions for ${user.firstName || user.email}`}
        className="rounded-lg p-1.5 text-[#7D5E4C] transition-colors hover:bg-[#EFE6D8] hover:text-[#3D1E10]"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: coords.top, left: coords.left }}
            className="fixed z-50 w-48 overflow-hidden clay-card rounded-xl p-1.5"
          >
            <button
              type="button"
              onClick={() => trigger('view')}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#523324] hover:bg-[#FAF5EC]"
            >
              <Eye className="h-3.5 w-3.5 text-[#9A7B68]" />
              View Profile
            </button>

            {user.role === 'company' &&
              user.verificationStatus !== 'verified' && (
                <button
                  type="button"
                  onClick={() => trigger('verify')}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify Company
                </button>
              )}

            {user.role === 'company' && (
              <button
                type="button"
                onClick={() => trigger('adAccess')}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#9E1B24] hover:bg-[#F9EDED]"
              >
                <Megaphone className="h-3.5 w-3.5" />
                Plan & Quota
              </button>
            )}

            {!isSelf && (
              <>
                <button
                  type="button"
                  onClick={() => trigger('role')}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#523324] hover:bg-[#FAF5EC]"
                >
                  <UserCog className="h-3.5 w-3.5 text-[#9A7B68]" />
                  Change Role
                </button>
                <button
                  type="button"
                  onClick={() => trigger('toggleStatus')}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium ${user.isActive !== false
                    ? 'text-amber-700 hover:bg-amber-50'
                    : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                >
                  {user.isActive !== false ? (
                    <>
                      <UserX className="h-3.5 w-3.5" />
                      Suspend Account
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5" />
                      Reactivate Account
                    </>
                  )}
                </button>
                <div className="my-1 border-t border-[#EFE6D8]" />
                <button
                  type="button"
                  onClick={() => trigger('delete')}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete User
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
};

const UserDetailDrawer = ({ userId, isSelf, onClose, onAction }) => {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminService.getUserById(userId);
        const data = res?.data || res;
        if (mounted) setDetail(data.user || data);
      } catch {
        toast.error('Failed to load user details.');
        onClose();
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [userId, onClose]);

  if (!userId) return null;

  const isCompanyUser = detail?.role === 'company';
  const vMeta = VERIFICATION_BADGES[detail?.verificationStatus || 'unverified'];

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex justify-end">
      <div className="pointer-events-auto flex-1" onClick={onClose} />
      <div className="pointer-events-auto flex h-full w-full max-w-lg flex-col rounded-l-3xl bg-[#FFFDF9] shadow-[-20px_0_48px_-10px_rgba(43,20,10,0.32),inset_0_4px_10px_#FFFFFF]">
        <div className="flex items-center justify-between rounded-tl-3xl bg-[#2B140A] px-6 py-4 text-[#FFFDF9]">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#D8C5B4] uppercase">
              Inspector
            </p>
            <h3 className="text-base font-extrabold">User Profile</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-xl bg-[#3D1E10] p-2 text-[#FAF5EC] transition-colors hover:bg-[#523324]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-16 animate-pulse rounded-xl bg-[#EFE6D8]" />
              <div className="h-32 animate-pulse rounded-xl bg-[#EFE6D8]" />
              <div className="h-24 animate-pulse rounded-xl bg-[#EFE6D8]" />
            </div>
          ) : detail ? (
            <>
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold ${
                    detail.role === 'admin'
                      ? 'clay-btn-espresso'
                      : detail.role === 'company'
                        ? 'clay-btn-primary'
                        : 'clay-recessed text-[#3D1E10]'
                  }`}
                >
                  {getInitials(detail.firstName, detail.lastName)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-xl font-extrabold text-[#3D1E10]">
                    {isCompanyUser && detail.companyName
                      ? detail.companyName
                      : `${detail.firstName || ''} ${detail.lastName || ''}`.trim()}
                  </h4>
                  <p className="truncate text-xs text-[#7D5E4C]">
                    {formatContact(detail)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className={ROLE_BADGE_CLASSES[detail.role] || 'text-[#523324]'}>
                      {ROLE_LABELS[detail.role] || detail.role}
                    </span>
                    <span className="text-[#9A7B68]">·</span>
                    <span className={detail.isActive !== false ? 'text-[#25643E]' : 'text-[#9E1B24]'}>
                      {detail.isActive !== false ? 'Active Account' : 'Suspended'}
                    </span>
                    {isCompanyUser && (
                      <>
                        <span className="text-[#9A7B68]">·</span>
                        <span className={vMeta.cls}>{vMeta.label}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="clay-recessed rounded-2xl p-4">
                  <p className="text-[11px] font-bold tracking-wider text-[#7D5E4C] uppercase">
                    {isCompanyUser ? 'Jobs Posted' : 'Applications'}
                  </p>
                  <p className="tabular-nums mt-1.5 text-3xl font-extrabold text-[#3D1E10]">
                    {isCompanyUser
                      ? (detail.jobCount ?? 0)
                      : (detail.applicationCount ?? 0)}
                  </p>
                </div>
                <div className="clay-recessed rounded-2xl p-4">
                  <p className="text-[11px] font-bold tracking-wider text-[#7D5E4C] uppercase">
                    {isCompanyUser ? 'Plan / Quota' : 'Phone'}
                  </p>
                  <p className="mt-1.5 truncate text-base font-extrabold text-[#3D1E10]">
                    {isCompanyUser
                      ? detail.canPostJobs
                        ? formatPlanSummary(detail) || 'Enabled'
                        : 'Locked'
                      : detail.phone || 'Not provided'}
                  </p>
                  {isCompanyUser &&
                    detail.canPostJobs &&
                    detail.adAccessExpiresAt && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#7D5E4C]">
                        Expires {formatDate(detail.adAccessExpiresAt)}
                      </p>
                    )}
                </div>
              </div>

              <div className="clay-recessed divide-y divide-[#E2D4C0] rounded-2xl">
                <div className="flex items-center gap-3 px-4 py-3.5 text-xs font-semibold text-[#523324]">
                  <Mail className="h-4 w-4 text-[#7D5E4C]" />
                  <span>{formatContact(detail)}</span>
                </div>
                {(detail.district || detail.city || detail.companyLocation) && (
                  <div className="flex items-center gap-3 px-4 py-3.5 text-xs font-semibold text-[#523324]">
                    <MapPin className="h-4 w-4 text-[#7D5E4C]" />
                    <span>
                      {detail.companyLocation ||
                        [detail.city, detail.district]
                          .filter(Boolean)
                          .join(', ')}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-3 px-4 py-3.5 text-xs font-semibold text-[#523324]">
                  <Calendar className="h-4 w-4 text-[#7D5E4C]" />
                  <span>Registered {formatDate(detail.createdAt)}</span>
                </div>
              </div>

              {isCompanyUser && detail.companyDescription && (
                <div>
                  <h5 className="text-xs font-bold tracking-wider text-[#9A7B68] uppercase">
                    Company Description
                  </h5>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#664939]">
                    {detail.companyDescription}
                  </p>
                </div>
              )}

              {detail.role === 'candidate' && detail.skills?.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold tracking-wider text-[#9A7B68] uppercase">
                    Skills
                  </h5>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detail.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-[#EFE6D8] px-2.5 py-1 text-xs font-medium text-[#523324]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {detail && (
          <div className="flex flex-wrap gap-2 border-t border-[#EFE6D8] bg-[#F3ECE0] px-6 py-4">
            {isCompanyUser && detail.verificationStatus !== 'verified' && (
              <button
                type="button"
                onClick={() => onAction('verify', detail)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 clay-btn-green px-3.5 py-2 text-xs font-bold"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Verify Company
              </button>
            )}
            {isCompanyUser && (
              <button
                type="button"
                onClick={() => onAction('adAccess', detail)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E8C5C7] bg-[#F4E3E4] px-3.5 py-2 text-xs font-semibold text-[#9E1B24] hover:bg-[#EAD1D3]"
              >
                <Megaphone className="h-3.5 w-3.5" />
                Plan & Quota
              </button>
            )}
            {!isSelf && (
              <button
                type="button"
                onClick={() => onAction('toggleStatus', detail)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${detail.isActive !== false
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
              >
                {detail.isActive !== false ? 'Suspend' : 'Activate'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const ManageUsersPage = () => {
  const { user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role');
  const initialSearch = searchParams.get('search') || '';

  const [activeTab, setActiveTab] = useState(
    USER_TABS.some((t) => t.key === initialRole) ? initialRole : 'all',
  );
  const [verificationFilter, setVerificationFilter] = useState('');
  const [sortOption, setSortOption] = useState('newest');
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [drawerUserId, setDrawerUserId] = useState(null);
  const [roleModalUser, setRoleModalUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [adModalUser, setAdModalUser] = useState(null);
  const [adCanPost, setAdCanPost] = useState(true);
  const [adPlanType, setAdPlanType] = useState('district');
  const [adDays, setAdDays] = useState(30);
  const [adMaxJobs, setAdMaxJobs] = useState('1');
  const [adMaxDistricts, setAdMaxDistricts] = useState('1');
  const [adAllOverTN, setAdAllOverTN] = useState(false);
  const [adAllowedDistricts, setAdAllowedDistricts] = useState([]);
  const [adCanUrgentJobs, setAdCanUrgentJobs] = useState(true);
  const [adCanFeatureJobs, setAdCanFeatureJobs] = useState(false);
  const [adNote, setAdNote] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearchInput(q);
      setDebouncedSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, sort: sortOption };
      if (activeTab === 'suspended') {
        params.isActive = 'false';
      } else if (activeTab !== 'all') {
        params.role = activeTab;
      }
      if (verificationFilter) params.verificationStatus = verificationFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await adminService.getAllUsers(params);
      const list = res.data || res.users || [];
      setUsers(Array.isArray(list) ? list : []);
      setPagination(res.pagination || null);
    } catch {
      toast.error('Failed to load platform users.');
    } finally {
      setLoading(false);
    }
  }, [page, sortOption, activeTab, verificationFilter, debouncedSearch]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleExportCsv = () => {
    if (!users.length) {
      toast.error('No users in current view to export.');
      return;
    }
    const headers = [
      'Name / Company',
      'Email',
      'Role',
      'Account Status',
      'Verification Status',
      'Activity Count',
      'Joined Date',
    ];
    const rows = users.map((u) => {
      const displayName =
        u.role === 'company' && u.companyName
          ? u.companyName
          : `${u.firstName || ''} ${u.lastName || ''}`.trim();
      const activity =
        u.role === 'company'
          ? `${u.jobCount ?? 0} jobs`
          : `${u.applicationCount ?? 0} apps`;
      return [
        escapeCsv(displayName),
        escapeCsv(u.email),
        escapeCsv(ROLE_LABELS[u.role] || u.role),
        escapeCsv(u.isActive !== false ? 'Active' : 'Suspended'),
        escapeCsv(
          u.role === 'company' ? u.verificationStatus || 'unverified' : 'N/A',
        ),
        escapeCsv(activity),
        escapeCsv(formatDate(u.createdAt)),
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hireme-users-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${users.length} users to CSV`);
  };

  const handleAction = async (type, targetUser) => {
    if (type === 'view') {
      setDrawerUserId(targetUser._id);
      return;
    }
    if (type === 'verify') {
      try {
        await adminService.reviewCompanyVerification(targetUser._id, {
          status: 'verified',
        });
        toast.success(
          `${targetUser.companyName || targetUser.firstName} verified.`,
        );
        fetchUsers();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to verify company.');
      }
      return;
    }
    if (type === 'adAccess') {
      const p = targetUser.adPermissions || {};
      setAdModalUser(targetUser);
      setAdCanPost(true);
      setAdPlanType(
        p.planType && p.planType !== 'none' ? p.planType : 'district',
      );
      setAdDays(p.durationDays || 30);
      setAdMaxJobs(
        p.maxJobs !== null && p.maxJobs !== undefined ? String(p.maxJobs) : '1',
      );
      setAdMaxDistricts(
        p.maxDistricts !== null && p.maxDistricts !== undefined
          ? String(p.maxDistricts)
          : '1',
      );
      setAdAllOverTN(Boolean(p.allOverTN));
      setAdAllowedDistricts(
        Array.isArray(p.allowedDistricts) ? p.allowedDistricts : [],
      );
      setAdCanUrgentJobs(
        p.canUrgentJobs !== undefined ? Boolean(p.canUrgentJobs) : true,
      );
      setAdCanFeatureJobs(Boolean(p.canFeatureJobs));
      setAdNote(targetUser.adPaymentNote || '');
      return;
    }
    if (type === 'role') {
      setRoleModalUser(targetUser);
      setSelectedRole(targetUser.role);
      return;
    }
    if (type === 'toggleStatus') {
      try {
        const nextActive = targetUser.isActive === false;
        await adminService.updateUserStatus(targetUser._id, {
          isActive: nextActive,
        });
        toast.success(
          nextActive ? 'Account reactivated.' : 'Account suspended.',
        );
        setDrawerUserId(null);
        fetchUsers();
      } catch (err) {
        toast.error(
          err.response?.data?.message || 'Failed to update account status.',
        );
      }
      return;
    }
    if (type === 'delete') {
      setConfirmModal({
        title: 'Delete User Permanently',
        message: `Remove ${targetUser.email} and all associated listings/applications? This action cannot be undone.`,
        targetId: targetUser._id,
      });
    }
  };

  const handleRoleUpdate = async (e) => {
    e.preventDefault();
    if (!roleModalUser || selectedRole === roleModalUser.role) {
      setRoleModalUser(null);
      return;
    }
    setActionLoading(true);
    try {
      await adminService.updateUserRole(roleModalUser._id, {
        role: selectedRole,
      });
      toast.success(`Role updated to ${ROLE_LABELS[selectedRole]}.`);
      setRoleModalUser(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAdAccessUpdate = async (e) => {
    e.preventDefault();
    if (!adModalUser) return;
    setActionLoading(true);
    try {
      const payload = {
        canPostJobs: adCanPost,
        adPaymentNote: adNote.trim(),
      };
      if (adCanPost) {
        payload.durationDays = Number(adDays) > 0 ? Number(adDays) : 30;
        payload.planType = adPlanType;
        payload.maxJobs = adMaxJobs === '' ? null : Number(adMaxJobs);
        payload.allOverTN = adAllOverTN;
        payload.maxDistricts = adAllOverTN
          ? 39
          : adMaxDistricts === ''
            ? null
            : Number(adMaxDistricts);
        payload.allowedDistricts = adAllOverTN ? [] : adAllowedDistricts;
        payload.canUrgentJobs = adCanUrgentJobs;
        payload.canFeatureJobs = adCanFeatureJobs;
      }
      await adminService.updateUserAdAccess(adModalUser._id, payload);
      toast.success(
        adCanPost
          ? 'Employer plan & permissions updated.'
          : 'Employer ad posting revoked.',
      );
      setAdModalUser(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update ad access.');
    } finally {
      setActionLoading(false);
    }
  };

  const executeDelete = async () => {
    if (!confirmModal) return;
    setActionLoading(true);
    try {
      await adminService.deleteUser(confirmModal.targetId);
      toast.success('User deleted.');
      setConfirmModal(null);
      setDrawerUserId(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#3D1E10] sm:text-2xl">
            Users Management
          </h1>
          <p className="mt-0.5 text-sm text-[#7D5E4C]">
            Verify local employers, inspect candidate profiles, and manage
            account access.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchUsers}
            className="inline-flex items-center gap-1.5 clay-btn-cream px-3.5 py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#7D5E4C]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E1B24] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#8A161E]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Tabs + Filters Bar */}
      <div className="clay-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Segmented Role Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#EFE6D8]/80 p-1">
            {USER_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${active
                    ? 'bg-[#FFFDF9] text-[#3D1E10] shadow-2xs'
                    : 'text-[#664939] hover:text-[#3D1E10]'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-52 flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9A7B68]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, company, email..."
                aria-label="Search users"
                className="w-full rounded-lg border border-[#E5DACA] bg-[#FAF5EC] py-1.5 pr-3 pl-9 text-xs text-[#3D1E10] placeholder:text-[#9A7B68] focus:border-[#9E1B24] focus:bg-[#FFFDF9] focus:outline-none sm:text-sm"
              />
            </div>

            <select
              value={verificationFilter}
              onChange={(e) => {
                setVerificationFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by verification status"
              className="rounded-lg border border-[#E5DACA] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#523324] focus:border-[#9E1B24] focus:outline-none sm:text-sm"
            >
              {VERIFICATION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>

            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              aria-label="Sort users"
              className="rounded-lg border border-[#E5DACA] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#523324] focus:border-[#9E1B24] focus:outline-none sm:text-sm"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Data Table / Mobile List */}
      <div className="overflow-hidden clay-card shadow-sm">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-[#EFE6D8]"
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-[#3D1E10]">
              No users match these filters
            </h3>
            <p className="mt-1 text-xs text-[#7D5E4C]">
              Try clearing your search or switching role tabs.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-[#E2D4C0] bg-[#F3ECE0] text-[11px] font-extrabold tracking-wider text-[#523324] uppercase">
                    <th className="px-5 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Verification / Status</th>
                    <th className="px-4 py-3">Activity</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D8] text-sm">
                  {users.map((u) => {
                    const isSelf = currentUser?._id === u._id;
                    const displayName =
                      u.role === 'company' && u.companyName
                        ? u.companyName
                        : `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                        'User';
                    const vMeta =
                      VERIFICATION_BADGES[u.verificationStatus || 'unverified'];
                    const isPlanOpen = adModalUser?._id === u._id;
                    const isInspected = drawerUserId === u._id;

                    return (
                      <Fragment key={u._id}>
                        <tr
                          onClick={() => setDrawerUserId(u._id)}
                          className={`group cursor-pointer transition-colors ${
                            isInspected
                              ? 'border-l-4 border-l-[#9E1B24] bg-[#F9EDED]'
                              : isPlanOpen
                                ? 'bg-[#FAF5EC]'
                                : 'hover:bg-[#FAF5EC]'
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                                  u.role === 'admin'
                                    ? 'clay-btn-espresso'
                                    : u.role === 'company'
                                      ? 'clay-btn-primary'
                                      : 'clay-recessed text-[#3D1E10]'
                                }`}
                              >
                                {getInitials(u.firstName, u.lastName)}
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setDrawerUserId(u._id)}
                                  className="truncate text-left text-sm font-semibold text-[#3D1E10] hover:text-[#9E1B24]"
                                >
                                  {displayName}
                                </button>
                                <p className="truncate text-xs text-[#7D5E4C]">
                                  {formatContact(u)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold">
                            <span
                              className={
                                ROLE_BADGE_CLASSES[u.role] || 'text-[#523324]'
                              }
                            >
                              {ROLE_LABELS[u.role] || u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {u.role === 'company' ? (
                                <span
                                  className={`inline-flex items-center gap-1 ${vMeta.cls}`}
                                >
                                  {u.verificationStatus === 'verified' ? (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  ) : u.verificationStatus === 'pending' ? (
                                    <Clock className="h-3.5 w-3.5" />
                                  ) : null}
                                  {vMeta.label}
                                </span>
                              ) : (
                                <span className="text-[#9A7B68]">—</span>
                              )}
                              {u.isActive === false && (
                                <span className="font-bold text-[#9E1B24]">
                                  · Suspended
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="tabular-nums px-4 py-3.5 text-xs font-medium text-[#664939]">
                            {u.role === 'company' ? (
                              <span className="inline-flex items-center gap-1.5">
                                <Briefcase className="h-3.5 w-3.5 text-[#9A7B68]" />
                                {u.jobCount ?? 0} jobs
                                {u.canPostJobs ? (
                                  <span className="font-semibold text-[#25643E]">
                                    · {formatPlanSummary(u) || 'Ad Pass'}
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5 text-[#9A7B68]" />
                                {u.applicationCount ?? 0} applied
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#7D5E4C]">
                            {formatDate(u.createdAt)}
                          </td>
                          <td
                            className="px-5 py-3.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1.5">
                              {u.role === 'company' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    isPlanOpen
                                      ? setAdModalUser(null)
                                      : handleAction('adAccess', u)
                                  }
                                  className={
                                    isPlanOpen
                                      ? 'clay-btn-primary px-2.5 py-1 text-xs font-bold'
                                      : 'clay-btn-cream px-2.5 py-1 text-xs font-bold text-[#9E1B24]'
                                  }
                                >
                                  {isPlanOpen ? 'Close Plan' : 'Plan / Quota'}
                                </button>
                              )}
                            <ActionsDropdown
                              user={u}
                              isSelf={isSelf}
                              onAction={handleAction}
                            />
                          </div>
                        </td>
                      </tr>
                      {isPlanOpen && (
                        <tr className="bg-[#FAF5EC]">
                          <td colSpan={6} className="px-6 py-5">
                            <form
                              onSubmit={handleAdAccessUpdate}
                              className="clay-recessed space-y-5 rounded-2xl p-6 sm:p-7"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <h3 className="text-base font-extrabold text-[#3D1E10]">
                                    Employer Plan & Permissions — {displayName}
                                  </h3>
                                  <p className="mt-0.5 text-xs text-[#7D5E4C]">
                                    Set duration, active job limit, and district coverage inline
                                  </p>
                                </div>
                                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#FFFDF9] px-4 py-2.5 text-sm font-bold text-[#3D1E10]">
                                  <input
                                    type="checkbox"
                                    checked={adCanPost}
                                    onChange={(e) => setAdCanPost(e.target.checked)}
                                    className="h-4.5 w-4.5 rounded text-[#9E1B24]"
                                  />
                                  Allow Job Posting
                                </label>
                              </div>

                              {adCanPost && (
                                <>
                                  <div>
                                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#523324]">
                                      Quick Plan Presets
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {PLAN_PRESETS.map((preset) => (
                                        <button
                                          key={preset.key}
                                          type="button"
                                          onClick={() => {
                                            setAdPlanType(preset.planType);
                                            setAdDays(preset.days);
                                            setAdMaxJobs(preset.maxJobs);
                                            setAdMaxDistricts(preset.maxDistricts);
                                            setAdAllOverTN(preset.allOverTN);
                                            if (preset.allOverTN) setAdAllowedDistricts([]);
                                          }}
                                          className="rounded-xl bg-[#FFFDF9] px-3.5 py-2 text-xs font-bold text-[#523324] hover:bg-[#F9EDED] hover:text-[#9E1B24]"
                                        >
                                          {preset.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <div>
                                      <label className="block text-xs font-bold text-[#523324]">
                                        Duration (Days)
                                      </label>
                                      <input
                                        type="number"
                                        min="1"
                                        max="3650"
                                        value={adDays}
                                        onChange={(e) => setAdDays(e.target.value)}
                                        className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-bold text-[#523324]">
                                        Max Active Jobs
                                      </label>
                                      <input
                                        type="number"
                                        min="0"
                                        max="500"
                                        placeholder="Unlimited"
                                        value={adMaxJobs}
                                        onChange={(e) => {
                                          setAdMaxJobs(e.target.value);
                                          setAdPlanType('custom');
                                        }}
                                        className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-bold text-[#523324]">
                                        Max Districts
                                      </label>
                                      <input
                                        type="number"
                                        min="0"
                                        max="39"
                                        disabled={adAllOverTN}
                                        placeholder={adAllOverTN ? 'All 39' : 'Unlimited'}
                                        value={adAllOverTN ? '39' : adMaxDistricts}
                                        onChange={(e) => {
                                          setAdMaxDistricts(e.target.value);
                                          setAdPlanType('custom');
                                        }}
                                        className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none disabled:opacity-60"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-bold text-[#523324]">
                                        Payment / Reference Note
                                      </label>
                                      <input
                                        type="text"
                                        value={adNote}
                                        onChange={(e) => setAdNote(e.target.value)}
                                        placeholder="UPI Ref #99214 • 30d"
                                        className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#3D1E10] outline-none"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-3">
                                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#FFFDF9] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#3D1E10]">
                                      <input
                                        type="checkbox"
                                        checked={adAllOverTN}
                                        onChange={(e) => {
                                          setAdAllOverTN(e.target.checked);
                                          setAdPlanType(e.target.checked ? 'all-tn' : 'custom');
                                        }}
                                        className="h-4.5 w-4.5 rounded text-[#9E1B24]"
                                      />
                                      All Over Tamil Nadu (38 Districts + Puducherry)
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#FFFDF9] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#3D1E10]">
                                      <input
                                        type="checkbox"
                                        checked={adCanUrgentJobs}
                                        onChange={(e) => setAdCanUrgentJobs(e.target.checked)}
                                        className="h-4.5 w-4.5 rounded text-[#9E1B24]"
                                      />
                                      Can mark Urgent
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#FFFDF9] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#3D1E10]">
                                      <input
                                        type="checkbox"
                                        checked={adCanFeatureJobs}
                                        onChange={(e) => setAdCanFeatureJobs(e.target.checked)}
                                        className="h-4.5 w-4.5 rounded text-[#9E1B24]"
                                      />
                                      Can Feature jobs
                                    </label>
                                  </div>

                                  {!adAllOverTN && (
                                    <div>
                                      <p className="mb-2 text-xs font-bold text-[#523324]">
                                        Lock to Specific Districts (optional — leave empty for any {adMaxDistricts || 'unlimited'} district(s))
                                      </p>
                                      <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto rounded-xl bg-[#FFFDF9] p-3">
                                        {TN_ALL_DISTRICTS.map((dist) => {
                                          const selected = adAllowedDistricts.includes(dist);
                                          return (
                                            <button
                                              key={dist}
                                              type="button"
                                              onClick={() =>
                                                setAdAllowedDistricts((prev) =>
                                                  selected
                                                    ? prev.filter((d) => d !== dist)
                                                    : [...prev, dist],
                                                )
                                              }
                                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                                selected
                                                  ? 'bg-[#9E1B24] text-[#FFFDF9]'
                                                  : 'bg-[#EFE6D8] text-[#523324] hover:bg-[#E5DACA]'
                                                  }`}
                                              >
                                                {dist}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </>
                                )}

                              <div className="flex justify-end gap-3 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setAdModalUser(null)}
                                  className="clay-btn-cream px-5 py-2.5 text-sm font-bold"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={actionLoading}
                                  className="clay-btn-primary px-6 py-2.5 text-sm font-bold disabled:opacity-50"
                                >
                                  Save Permissions
                                </button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="divide-y divide-[#EFE6D8] md:hidden">
              {users.map((u) => {
                const isSelf = currentUser?._id === u._id;
                const displayName =
                  u.role === 'company' && u.companyName
                    ? u.companyName
                    : `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                    'User';
                return (
                  <div key={u._id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDrawerUserId(u._id)}
                        className="flex min-w-0 items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4E3E4] text-xs font-bold text-[#9E1B24]">
                          {getInitials(u.firstName, u.lastName)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#3D1E10]">
                            {displayName}
                          </p>
                          <p className="truncate text-xs text-[#7D5E4C]">
                            {formatContact(u)}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5">
                        {u.role === 'company' && (
                          <button
                            type="button"
                            onClick={() =>
                              adModalUser?._id === u._id
                                ? setAdModalUser(null)
                                : handleAction('adAccess', u)
                            }
                            className="clay-btn-cream px-2.5 py-1 text-xs font-bold text-[#9E1B24]"
                          >
                            {adModalUser?._id === u._id ? 'Close' : 'Plan'}
                          </button>
                        )}
                        <ActionsDropdown
                          user={u}
                          isSelf={isSelf}
                          onAction={handleAction}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-bold ${ROLE_BADGE_CLASSES[u.role] || 'text-[#523324]'
                          }`}
                      >
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                      <span className="text-[#7D5E4C]">
                        Joined {formatDate(u.createdAt)}
                      </span>
                    </div>
                    {adModalUser?._id === u._id && (
                      <form
                        onSubmit={handleAdAccessUpdate}
                        className="clay-recessed space-y-3 rounded-xl p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#3D1E10]">
                            Plan & Quota
                          </span>
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-[#3D1E10]">
                            <input
                              type="checkbox"
                              checked={adCanPost}
                              onChange={(e) => setAdCanPost(e.target.checked)}
                              className="h-4 w-4 rounded text-[#9E1B24]"
                            />
                            Allow Posting
                          </label>
                        </div>
                        {adCanPost && (
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="number"
                              min="1"
                              placeholder="Days"
                              value={adDays}
                              onChange={(e) => setAdDays(e.target.value)}
                              className="rounded-lg bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#3D1E10] outline-none"
                            />
                            <input
                              type="number"
                              min="0"
                              placeholder="Jobs"
                              value={adMaxJobs}
                              onChange={(e) => setAdMaxJobs(e.target.value)}
                              className="rounded-lg bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#3D1E10] outline-none"
                            />
                            <input
                              type="number"
                              min="0"
                              disabled={adAllOverTN}
                              placeholder="Districts"
                              value={adAllOverTN ? '39' : adMaxDistricts}
                              onChange={(e) => setAdMaxDistricts(e.target.value)}
                              className="rounded-lg bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#3D1E10] outline-none disabled:opacity-60"
                            />
                          </div>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAdModalUser(null)}
                            className="clay-btn-cream px-3 py-1.5 text-xs font-bold"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={actionLoading}
                            className="clay-btn-primary px-3 py-1.5 text-xs font-bold"
                          >
                            Save
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page || page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total ?? users.length}
          itemsPerPage={pagination.limit || 20}
          onPageChange={setPage}
        />
      )}

      {/* User Detail Slide-Over Drawer */}
      <UserDetailDrawer
        userId={drawerUserId}
        isSelf={currentUser?._id === drawerUserId}
        onClose={() => setDrawerUserId(null)}
        onAction={handleAction}
      />

      {/* Change Role Modal */}
      {roleModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#EFE6D8] p-4">
          <div className="w-full max-w-sm clay-card p-6">
            <h3 className="text-base font-bold text-[#3D1E10]">
              Change User Role
            </h3>
            <p className="mt-1 text-xs text-[#7D5E4C]">
              Assign a new role for {roleModalUser.email}
            </p>
            <form onSubmit={handleRoleUpdate} className="mt-4 space-y-4">
              <div className="space-y-2">
                {['candidate', 'company', 'admin'].map((r) => (
                  <label
                    key={r}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm font-medium ${selectedRole === r
                      ? 'border-[#9E1B24] bg-[#F4E3E4] text-[#7A131A]'
                      : 'border-[#E5DACA] text-[#523324] hover:bg-[#FAF5EC]'
                      }`}
                  >
                    <span>{ROLE_LABELS[r]}</span>
                    <input
                      type="radio"
                      name="role"
                      value={r}
                      checked={selectedRole === r}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="text-[#9E1B24]"
                    />
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRoleModalUser(null)}
                  className="clay-btn-cream px-3.5 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="clay-btn-primary px-4 py-2 text-xs font-bold disabled:opacity-50"
                >
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#EFE6D8] p-4">
          <div className="w-full max-w-sm clay-card p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#3D1E10]">
                  {confirmModal.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#664939]">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="clay-btn-cream px-3.5 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                disabled={actionLoading}
                className="clay-btn-primary px-4 py-2 text-xs font-bold disabled:opacity-50"
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageUsersPage;
