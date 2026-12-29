import { useState, useEffect, useCallback, useRef } from 'react';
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
  admin: 'bg-rose-50 text-rose-700 ring-rose-200/70',
  company: 'bg-blue-50 text-blue-700 ring-blue-200/70',
  candidate: 'bg-teal-50 text-teal-700 ring-teal-200/70',
};

const ROLE_LABELS = {
  admin: 'Admin',
  company: 'Company',
  candidate: 'Candidate',
};

const VERIFICATION_BADGES = {
  verified: { label: 'Verified', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70' },
  pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-800 ring-amber-200/70' },
  rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 ring-rose-200/70' },
  unverified: { label: 'Unverified', cls: 'bg-slate-100 text-slate-600 ring-slate-200/70' },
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
        className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: coords.top, left: coords.left }}
            className="fixed z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
          >
            <button
              type="button"
              onClick={() => trigger('view')}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5 text-slate-400" />
              View Profile
            </button>

            {user.role === 'company' && user.verificationStatus !== 'verified' && (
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
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-blue-700 hover:bg-blue-50"
              >
                <Megaphone className="h-3.5 w-3.5" />
                Manage Ad Access
              </button>
            )}

            {!isSelf && (
              <>
                <button
                  type="button"
                  onClick={() => trigger('role')}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <UserCog className="h-3.5 w-3.5 text-slate-400" />
                  Change Role
                </button>
                <button
                  type="button"
                  onClick={() => trigger('toggleStatus')}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium ${
                    user.isActive !== false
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
                <div className="my-1 border-t border-slate-100" />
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
          document.body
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
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-2xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-950">User Profile Inspector</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : detail ? (
            <>
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-base font-bold text-blue-700">
                  {getInitials(detail.firstName, detail.lastName)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-lg font-bold text-slate-950">
                    {isCompanyUser && detail.companyName
                      ? detail.companyName
                      : `${detail.firstName || ''} ${detail.lastName || ''}`.trim()}
                  </h4>
                  <p className="truncate text-xs text-slate-500">{detail.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                        ROLE_BADGE_CLASSES[detail.role] || 'bg-slate-100 text-slate-700 ring-slate-200'
                      }`}
                    >
                      {ROLE_LABELS[detail.role] || detail.role}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        detail.isActive !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {detail.isActive !== false ? 'Active Account' : 'Suspended'}
                    </span>
                    {isCompanyUser && (
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ring-1 ${vMeta.cls}`}
                      >
                        {vMeta.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    {isCompanyUser ? 'Jobs Posted' : 'Applications'}
                  </p>
                  <p className="tabular-nums mt-1 text-2xl font-bold text-slate-950">
                    {isCompanyUser ? detail.jobCount ?? 0 : detail.applicationCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    {isCompanyUser ? 'Ad Posting' : 'Phone'}
                  </p>
                  <p className="mt-1 truncate text-sm font-bold text-slate-900">
                    {isCompanyUser
                      ? detail.canPostJobs
                        ? 'Enabled'
                        : 'Locked'
                      : detail.phone || 'Not provided'}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-600">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{detail.email}</span>
                </div>
                {(detail.district || detail.city || detail.companyLocation) && (
                  <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-600">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>
                      {detail.companyLocation ||
                        [detail.city, detail.district].filter(Boolean).join(', ')}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-600">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>Registered {formatDate(detail.createdAt)}</span>
                </div>
              </div>

              {isCompanyUser && detail.companyDescription && (
                <div>
                  <h5 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Company Description
                  </h5>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {detail.companyDescription}
                  </p>
                </div>
              )}

              {detail.role === 'candidate' && detail.skills?.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Skills
                  </h5>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detail.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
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
          <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
            {isCompanyUser && detail.verificationStatus !== 'verified' && (
              <button
                type="button"
                onClick={() => onAction('verify', detail)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Verify Company
              </button>
            )}
            {isCompanyUser && (
              <button
                type="button"
                onClick={() => onAction('adAccess', detail)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Megaphone className="h-3.5 w-3.5" />
                Ad Access
              </button>
            )}
            {!isSelf && (
              <button
                type="button"
                onClick={() => onAction('toggleStatus', detail)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  detail.isActive !== false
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
    USER_TABS.some((t) => t.key === initialRole) ? initialRole : 'all'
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
  const [adDays, setAdDays] = useState(30);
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
        u.role === 'company' ? `${u.jobCount ?? 0} jobs` : `${u.applicationCount ?? 0} apps`;
      return [
        escapeCsv(displayName),
        escapeCsv(u.email),
        escapeCsv(ROLE_LABELS[u.role] || u.role),
        escapeCsv(u.isActive !== false ? 'Active' : 'Suspended'),
        escapeCsv(u.role === 'company' ? u.verificationStatus || 'unverified' : 'N/A'),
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
        await adminService.reviewCompanyVerification(targetUser._id, { status: 'verified' });
        toast.success(`${targetUser.companyName || targetUser.firstName} verified.`);
        fetchUsers();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to verify company.');
      }
      return;
    }
    if (type === 'adAccess') {
      setAdModalUser(targetUser);
      setAdCanPost(targetUser.canPostJobs !== undefined ? !targetUser.canPostJobs : true);
      setAdDays(30);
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
        await adminService.updateUserStatus(targetUser._id, { isActive: nextActive });
        toast.success(nextActive ? 'Account reactivated.' : 'Account suspended.');
        setDrawerUserId(null);
        fetchUsers();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to update account status.');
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
      await adminService.updateUserRole(roleModalUser._id, { role: selectedRole });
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
      if (adCanPost && Number(adDays) > 0) {
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + Number(adDays));
        payload.adAccessExpiresAt = expiry.toISOString();
      } else {
        payload.adAccessExpiresAt = null;
      }
      await adminService.updateUserAdAccess(adModalUser._id, payload);
      toast.success(adCanPost ? 'Employer ad posting enabled.' : 'Employer ad posting revoked.');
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
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Users Management
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Verify local employers, inspect candidate profiles, and manage account access.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchUsers}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Tabs + Filters Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Segmented Role Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100/80 p-1">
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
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
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, company, email..."
                aria-label="Search users"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <select
              value={verificationFilter}
              onChange={(e) => {
                setVerificationFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by verification status"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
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
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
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
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">No users match these filters</h3>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search or switching role tabs.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-5 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Verification / Status</th>
                    <th className="px-4 py-3">Activity</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => {
                    const isSelf = currentUser?._id === u._id;
                    const displayName =
                      u.role === 'company' && u.companyName
                        ? u.companyName
                        : `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'User';
                    const vMeta = VERIFICATION_BADGES[u.verificationStatus || 'unverified'];

                    return (
                      <tr
                        key={u._id}
                        className="group transition-colors hover:bg-slate-50/90"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
                              {getInitials(u.firstName, u.lastName)}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setDrawerUserId(u._id)}
                                className="truncate text-left text-sm font-semibold text-slate-900 hover:text-blue-700"
                              >
                                {displayName}
                              </button>
                              <p className="truncate text-xs text-slate-500">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                              ROLE_BADGE_CLASSES[u.role] || 'bg-slate-100 text-slate-700 ring-slate-200'
                            }`}
                          >
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {u.role === 'company' ? (
                              <span
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ring-1 ${vMeta.cls}`}
                              >
                                {u.verificationStatus === 'verified' ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : u.verificationStatus === 'pending' ? (
                                  <Clock className="h-3 w-3" />
                                ) : null}
                                {vMeta.label}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                            {u.isActive === false && (
                              <span className="rounded-lg bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
                                Suspended
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-xs font-medium text-slate-600">
                          {u.role === 'company' ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                              {u.jobCount ?? 0} jobs
                              {u.canPostJobs ? (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Ad Pass
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5">
                              <FileText className="h-3.5 w-3.5 text-slate-400" />
                              {u.applicationCount ?? 0} applied
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setDrawerUserId(u._id)}
                              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                            >
                              Inspect
                            </button>
                            <ActionsDropdown user={u} isSelf={isSelf} onAction={handleAction} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {users.map((u) => {
                const isSelf = currentUser?._id === u._id;
                const displayName =
                  u.role === 'company' && u.companyName
                    ? u.companyName
                    : `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'User';
                return (
                  <div key={u._id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDrawerUserId(u._id)}
                        className="flex min-w-0 items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                          {getInitials(u.firstName, u.lastName)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">{displayName}</p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>
                      </button>
                      <ActionsDropdown user={u} isSelf={isSelf} onAction={handleAction} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-lg px-2 py-0.5 font-semibold ring-1 ${
                          ROLE_BADGE_CLASSES[u.role] || 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                      <span className="text-slate-500">
                        Joined {formatDate(u.createdAt)}
                      </span>
                    </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-950">Change User Role</h3>
            <p className="mt-1 text-xs text-slate-500">
              Assign a new role for {roleModalUser.email}
            </p>
            <form onSubmit={handleRoleUpdate} className="mt-4 space-y-4">
              <div className="space-y-2">
                {['candidate', 'company', 'admin'].map((r) => (
                  <label
                    key={r}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm font-medium ${
                      selectedRole === r
                        ? 'border-blue-500 bg-blue-50/70 text-blue-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{ROLE_LABELS[r]}</span>
                    <input
                      type="radio"
                      name="role"
                      value={r}
                      checked={selectedRole === r}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="text-blue-600"
                    />
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRoleModalUser(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Ad Access Modal */}
      {adModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-950">Manage Employer Ad Access</h3>
            <p className="mt-1 text-xs text-slate-500">
              {adModalUser.companyName || adModalUser.email}
            </p>
            <form onSubmit={handleAdAccessUpdate} className="mt-4 space-y-4">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Allow Job Posting</p>
                  <p className="text-xs text-slate-500">Grant active subscription / ad clearance</p>
                </div>
                <input
                  type="checkbox"
                  checked={adCanPost}
                  onChange={(e) => setAdCanPost(e.target.checked)}
                  className="h-4 w-4 rounded text-blue-600"
                />
              </label>

              {adCanPost && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="3650"
                    value={adDays}
                    onChange={(e) => setAdDays(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Payment / Reference Note
                </label>
                <input
                  type="text"
                  value={adNote}
                  onChange={(e) => setAdNote(e.target.value)}
                  placeholder="e.g. UPI Ref #99214 • 30d plan"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdModalUser(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Save Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-950">{confirmModal.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                disabled={actionLoading}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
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
