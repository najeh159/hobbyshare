import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  Check,
  Crown,
  Eye,
  EyeOff,
  Flag,
  Mail,
  Package,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Button, { buttonClass } from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ImageWithFallback from '../components/ui/ImageWithFallback.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCategories } from '../context/CategoryContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/dates.js';

const FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'all', label: 'All' },
];

const CATEGORY_FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

const TABS = [
  { key: 'reports', label: 'Reports', icon: Flag },
  { key: 'members', label: 'Members', icon: Users },
  { key: 'categories', label: 'Categories', icon: Sparkles },
  { key: 'emails', label: 'Emails', icon: Mail },
];

const ADMIN_TAB = { key: 'admins', label: 'Admins', icon: Crown };

const REPORT_STATUS = {
  open: 'Open',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

const REQUEST_STATUS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

const PERMISSION_LABELS = {
  stats: 'General Stats',
  reports: 'Reports & Moderation',
  members: 'Members Directory',
  categories: 'Category Requests',
  emails: 'Email Inbox',
};

export default function Admin() {
  const { user } = useAuth();
  const { refresh: refreshCategories } = useCategories();
  const { toast } = useToast();

  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [emails, setEmails] = useState([]);
  const [categoryRequests, setCategoryRequests] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [filter, setFilter] = useState('open');
  const [categoryFilter, setCategoryFilter] = useState('pending');
  const [tab, setTab] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const isOwner = user?.role === 'owner';
  const isStaff = user?.role === 'admin' || isOwner;

  const can = useCallback(
    (key) => isOwner || (user?.role === 'admin' && user.adminPermissions?.[key] !== false),
    [isOwner, user]
  );

  const visibleTabs = useMemo(
    () => (isStaff ? TABS.filter((item) => can(item.key)) : []).concat(isOwner ? [ADMIN_TAB] : []),
    [can, isOwner, isStaff]
  );
  const activeTab = visibleTabs.some((item) => item.key === tab) ? tab : visibleTabs[0]?.key;

  const load = useCallback(async () => {
    setLoading(true);
    const jobs = [];
    if (can('stats')) jobs.push(api.get('/admin/stats').then((data) => setStats(data.stats)));
    if (can('reports')) {
      jobs.push(api.get(`/admin/reports?status=${filter}`).then((data) => setReports(data.reports)));
    }
    if (can('members')) jobs.push(api.get('/admin/users').then((data) => setUsers(data.users)));
    if (can('emails')) jobs.push(api.get('/admin/emails?limit=50').then((data) => setEmails(data.emails)));
    if (can('categories')) {
      jobs.push(
        api
          .get('/admin/category-requests?status=all&limit=100')
          .then((data) => setCategoryRequests(data.requests))
      );
    }
    if (isOwner) jobs.push(api.get('/admin/admins').then((data) => setAdmins(data.admins)));

    const results = await Promise.allSettled(jobs);
    const failure = results.find((result) => result.status === 'rejected');
    setError(failure ? failure.reason?.message || 'We couldn’t load the admin panel.' : '');
    setLoading(false);
  }, [can, filter, isOwner]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (user && !isStaff) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={ShieldAlert}
          title="Admins Only"
          description="This area is for the Trust and Safety team at HobbyShare."
          action={
            <Link to="/" className={buttonClass('dark', 'md')}>
              Back to Home
            </Link>
          }
        />
      </div>
    );
  }

  async function act(report, status, action, successMessage) {
    setBusy(`${report.id}:${action || status}`);
    try {
      await api.patch(`/admin/reports/${report.id}`, {
        status,
        action: action || 'none',
        note:
          action === 'hide_listing'
            ? 'Hidden after moderation review.'
            : report.resolutionNote || '',
      });
      toast.success(successMessage);
      await load();
    } catch (actionError) {
      toast.error(actionError.message);
    } finally {
      setBusy('');
    }
  }

  async function actCategory(request, status) {
    setBusy(`category:${request.id}`);
    try {
      await api.patch(`/admin/category-requests/${request.id}`, { status });
      toast.success(
        status === 'approved'
          ? `«${request.name}» is now available as a category option.`
          : `«${request.name}» has been rejected.`
      );
      if (status === 'approved') await refreshCategories();
      await load();
    } catch (actionError) {
      toast.error(actionError.message);
    } finally {
      setBusy('');
    }
  }

  async function addAdmin(event) {
    event.preventDefault();
    if (!adminEmail.trim()) return;
    setBusy('admin:add');
    try {
      const data = await api.post('/admin/admins', { email: adminEmail.trim() });
      setAdmins((current) => [...current.filter((item) => item.id !== data.admin.id), data.admin]);
      setAdminEmail('');
      toast.success(`${data.admin.name} can now access the admin panel.`);
    } catch (actionError) {
      toast.error(actionError.message);
    } finally {
      setBusy('');
    }
  }

  async function togglePermission(admin, key) {
    const next = { ...admin.permissions, [key]: !admin.permissions[key] };
    setBusy(`admin:${admin.id}:${key}`);
    try {
      const data = await api.patch(`/admin/admins/${admin.id}`, { permissions: next });
      setAdmins((current) => current.map((item) => (item.id === data.admin.id ? data.admin : item)));
      toast.success(`${admin.name}: ${PERMISSION_LABELS[key]} is now ${next[key] ? 'enabled' : 'disabled'}.`);
    } catch (actionError) {
      toast.error(actionError.message);
    } finally {
      setBusy('');
    }
  }

  async function testEmail() {
    setBusy('email:test');
    try {
      const data = await api.post('/admin/emails/test');
      const result = data.email || {};
      if (result.status === 'sent') {
        toast.success(`Test email sent to ${result.to} via ${result.provider}.`);
      } else {
        toast.error(result.error || `Sending failed (${result.status || 'Failed'}).`);
      }
      await load();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  async function removeAdmin(admin) {
    setBusy(`admin:${admin.id}:remove`);
    try {
      await api.delete(`/admin/admins/${admin.id}`);
      setAdmins((current) => current.filter((item) => item.id !== admin.id));
      toast.success(`${admin.name} has been downgraded to a regular member.`);
      await load();
    } catch (actionError) {
      toast.error(actionError.message);
    } finally {
      setBusy('');
    }
  }

  const filteredUsers = users.filter((item) => {
    if (!userQuery.trim()) return true;
    const needle = userQuery.trim().toLowerCase();
    return (
      item.name.toLowerCase().includes(needle) ||
      item.email.toLowerCase().includes(needle) ||
      (item.location?.city || '').toLowerCase().includes(needle)
    );
  });

  const filteredCategoryRequests = categoryRequests.filter(
    (request) => categoryFilter === 'all' || request.status === categoryFilter
  );

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">Trust & Safety</span>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Admin Panel
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Review reports, monitor listings, and keep the marketplace safe.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium">
          <ShieldCheck size={14} />
          Logged in as {user?.name}
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-danger/20 bg-danger-soft/50 px-4 py-3">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Retry
          </Button>
        </div>
      )}

      {can('stats') && (
        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {loading && !stats
            ? [0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-24 rounded-2xl" />)
            : stats && (
                <>
                  <StatCard icon={Users} label="Members" value={stats.users} note={`+${stats.newUsers} this week`} />
                  <StatCard
                    icon={Package}
                    label="Active Listings"
                    value={stats.activeListings}
                    note={`${stats.listings} total`}
                  />
                  <StatCard
                    icon={CalendarCheck2}
                    label="Active Bookings"
                    value={stats.activeBookings}
                    note={`${stats.bookings} since inception`}
                  />
                  <StatCard
                    icon={Flag}
                    label="Open Reports"
                    value={stats.openReports}
                    note={stats.openReports ? 'Requires attention' : 'All clear'}
                    highlight={stats.openReports > 0}
                  />
                </>
              )}
        </div>
      )}

      <div className="mt-7 flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1.5">
        {visibleTabs.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                isActive ? 'bg-ink text-bone' : 'text-muted hover:bg-bone hover:text-ink'
              }`}
            >
              <Icon size={15} /> {item.label}
              {item.key === 'categories' && stats?.pendingCategoryRequests > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive ? 'bg-lime text-ink' : 'bg-danger-soft text-danger'
                  }`}
                >
                  {stats.pendingCategoryRequests}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isStaff && !visibleTabs.length && (
        <div className="mt-6 rounded-2xl border border-line bg-surface px-4 py-6 text-center text-sm text-muted">
          Your admin account has no active sections. Please request access from the site owner.
        </div>
      )}

      {activeTab === 'reports' && (
        <section className="mt-6">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === item.value
                    ? 'bg-ink text-bone'
                    : 'border border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-40 rounded-3xl" />
              ))}
            </div>
          ) : !reports.length ? (
            <EmptyState
              icon={ShieldCheck}
              className="mt-6"
              title={filter === 'open' ? 'No Open Reports' : 'No Reports for this Filter'}
              description="When members report listings, profiles, or reviews, they appear here."
            />
          ) : (
            <div className="mt-4 space-y-3">
              {reports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  busy={busy}
                  onAct={act}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'members' && (
        <section className="mt-6">
          <div className="relative max-w-md">
            <Search size={15} className="absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={userQuery}
              onChange={(event) => setUserQuery(event.target.value)}
              placeholder="Search members by name, email, or city"
              className="input-base ps-10"
            />
          </div>

          <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
            {!filteredUsers.length ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No members match the search.</p>
            ) : (
              filteredUsers.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center gap-3 border-b border-line/60 px-4 py-3.5 last:border-b-0"
                >
                  <Avatar name={member.name} src={member.avatar} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/profile/${member.id}`}
                        className="truncate text-sm font-semibold hover:underline"
                      >
                        {member.name}
                      </Link>
                      {(member.role === 'admin' || member.role === 'owner') && (
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-lime">
                          {member.role === 'owner' ? 'Site Owner' : 'Admin'}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-muted">
                      {member.email} · {member.location?.city || 'No City'} · Joined{' '}
                      {formatDate(member.createdAt, { short: true })}
                    </p>
                  </div>
                  <div className="text-end text-xs text-muted">
                    <p className="font-display text-base font-semibold text-ink">
                      {member.listingCount}
                    </p>
                    <p>Listings</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {activeTab === 'categories' && (
        <section className="mt-6">
          <div className="rounded-2xl border border-line bg-lime-soft/40 px-4 py-3 text-[11px] leading-5 text-ink/70">
            Members can request a missing category type through the listing form. When you approve a request, it adds to all category options
            and sends a notification to the member; if you reject it, the catalog remains unchanged.
          </div>

          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
            {CATEGORY_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setCategoryFilter(item.value)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === item.value
                    ? 'bg-ink text-bone'
                    : 'border border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1].map((row) => (
                <Skeleton key={row} className="h-32 rounded-3xl" />
              ))}
            </div>
          ) : !filteredCategoryRequests.length ? (
            <EmptyState
              icon={Sparkles}
              className="mt-6"
              title={categoryFilter === 'pending' ? 'No Category Requests' : 'No Requests for this Filter'}
              description="When a member requests a new category, it appears here for review."
            />
          ) : (
            <div className="mt-4 space-y-3">
              {filteredCategoryRequests.map((request) => {
                const busyKey = `category:${request.id}`;
                return (
                  <article
                    key={request.id}
                    className="rounded-3xl border border-line bg-surface p-4 shadow-soft sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-lime-soft text-ink">
                        <Sparkles size={17} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-lg font-semibold">{request.name}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              request.status === 'approved'
                                ? 'bg-lime-soft text-ink'
                                : request.status === 'rejected'
                                  ? 'bg-danger-soft text-danger'
                                  : 'bg-bone text-muted'
                            }`}
                          >
                            {REQUEST_STATUS[request.status] || request.status}
                          </span>
                          <span className="text-[11px] text-muted">
                            {formatDate(request.createdAt, { short: true })}
                          </span>
                        </div>

                        <p className="mt-1 text-[11px] text-muted">
                          Requested by {request.requester?.name || 'Unknown Member'}
                          {request.requester?.email ? ` · ${request.requester.email}` : ''}
                        </p>

                        {request.note && (
                          <p className="mt-2 rounded-xl bg-bone/70 px-3 py-2 text-xs leading-5 text-ink/75">
                            {request.note}
                          </p>
                        )}

                        {request.status !== 'pending' && request.reviewedAt && (
                          <p className="mt-2 text-[11px] text-muted">
                            Reviewed by {request.reviewer?.name || 'Admin'} ·{' '}
                            {formatDate(request.reviewedAt, { short: true })}
                            {request.resolutionNote ? ` · ${request.resolutionNote}` : ''}
                          </p>
                        )}
                      </div>

                      {request.status === 'pending' && (
                        <div className="flex shrink-0 gap-2">
                          <Button
                            size="sm"
                            icon={Check}
                            loading={busy === busyKey}
                            disabled={busy === busyKey}
                            onClick={() => actCategory(request, 'approved')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            icon={X}
                            disabled={busy === busyKey}
                            onClick={() => actCategory(request, 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'emails' && (
        <section className="mt-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-lime-soft/40 px-4 py-3 text-[11px] leading-5 text-ink/70 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Emails serve the same notifications as the app and respect each member's preferences. The default transport saves locally;
              Set <code>EMAIL_TRANSPORT=gmail</code> (or <code>mailjet</code> / <code>brevo</code> /{' '}
              <code>resend</code>) with the appropriate keys to actually send. Gmail sends from your address without
              a domain.
            </p>
            <Button
              variant="dark"
              size="sm"
              className="shrink-0"
              disabled={busy === 'email:test'}
              onClick={testEmail}
            >
              <Mail size={14} />
              {busy === 'email:test' ? 'Sending…' : 'Send Test Email'}
            </Button>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-20 rounded-3xl" />
              ))}
            </div>
          ) : !emails.length ? (
            <EmptyState
              icon={Mail}
              className="mt-6"
              title="No Emails Yet"
              description="Rental requests, messages, reviews, and moderation updates appear here when sent."
            />
          ) : (
            <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
              {emails.map((email) => (
                <div
                  key={email.id}
                  className="border-b border-line/60 px-4 py-3.5 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold">{email.subject}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        email.status === 'sent'
                          ? 'bg-lime-soft text-ink'
                          : email.status === 'failed'
                            ? 'bg-danger-soft text-danger'
                            : 'bg-bone text-muted'
                      }`}
                    >
                      {email.status}
                    </span>
                    <span className="rounded-full bg-bone px-2 py-0.5 text-[10px] text-muted">
                      {email.type}
                    </span>
                    <span className="text-[11px] text-muted">
                      {formatDate(email.createdAt, { short: true })}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-muted">
                    To {email.recipientName ? `${email.recipientName} · ` : ''}
                    {email.to} · via {email.provider}
                    {email.providerId ? ` · id ${email.providerId.slice(0, 10)}…` : ''}
                  </p>
                  {email.error && <p className="mt-1 text-[11px] text-danger">{email.error}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'admins' && isOwner && (
        <section className="mt-6">
          <div className="rounded-2xl border border-line bg-lime-soft/40 px-4 py-3 text-[11px] leading-5 text-ink/70">
            As the site owner, you alone can add or remove admins and change the sections they can access. Admins cannot promote themselves or access this tab.
          </div>

          <form onSubmit={addAdmin} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={adminEmail}
              onChange={(event) => setAdminEmail(event.target.value)}
              placeholder="member@example.com — must have an account first"
              className="input-base flex-1"
            />
            <Button type="submit" variant="dark" disabled={busy === 'admin:add' || !adminEmail.trim()}>
              <UserPlus size={15} />
              {busy === 'admin:add' ? 'Adding…' : 'Add Admin'}
            </Button>
          </form>

          <div className="mt-4 space-y-3">
            {admins.map((admin) => {
              const isOwnerRow = admin.role === 'owner';
              return (
                <div key={admin.id} className="rounded-3xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={admin.name} src={admin.avatar} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{admin.name}</p>
                        <span
                          className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isOwnerRow ? 'bg-ink text-lime' : 'bg-bone text-ink'
                          }`}
                        >
                          {isOwnerRow && <Crown size={10} />}
                          {isOwnerRow ? 'Site Owner' : 'Admin'}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-muted">{admin.email}</p>
                    </div>
                    {!isOwnerRow && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy === `admin:${admin.id}:remove`}
                        onClick={() => removeAdmin(admin)}
                      >
                        <Trash2 size={13} />
                        Remove
                      </Button>
                    )}
                  </div>

                  {isOwnerRow ? (
                    <p className="mt-3 text-[11px] text-muted">
                      Full permissions on all sections. This account cannot be removed or restricted.
                    </p>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Object.entries(PERMISSION_LABELS).map(([key, label]) => {
                        const enabled = admin.permissions?.[key] !== false;
                        const rowBusy = busy === `admin:${admin.id}:${key}`;
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={rowBusy}
                            onClick={() => togglePermission(admin, key)}
                            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                              enabled
                                ? 'border-ink/20 bg-lime-soft text-ink'
                                : 'border-line bg-bone text-muted line-through'
                            }`}
                          >
                            {enabled ? <Check size={11} /> : <X size={11} />}
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note, highlight = false }) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        highlight ? 'border-danger/25 bg-danger-soft/40' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-muted">{label}</p>
        <Icon size={15} className="text-muted" />
      </div>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight">{value}</p>
      {note && <p className="mt-1 text-[11px] text-muted">{note}</p>}
    </div>
  );
}

function ReportCard({ report, busy, onAct }) {
  const target = report.target || {};
  const isOpen = report.status === 'open';

  return (
    <article className="rounded-3xl border border-line bg-surface p-4 shadow-soft sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2.5 py-1 text-[10px] font-semibold text-danger">
              <Flag size={11} /> {report.reason}
            </span>
            <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-medium text-muted">
              {REPORT_STATUS[report.status] || report.status}
            </span>
            <span className="text-[11px] text-muted">
              {formatDate(report.createdAt, { short: true })}
            </span>
          </div>

          <div className="mt-3 flex items-start gap-3">
            {target.image ? (
              <ImageWithFallback
                src={target.image}
                alt={target.label || 'Reported item'}
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-bone text-muted">
                <Flag size={18} />
              </span>
            )}
            <div className="min-w-0">
              {target.href ? (
                <Link
                  to={target.href}
                  className="line-clamp-1 text-sm font-semibold hover:underline"
                >
                  {target.label || 'Reported item'}
                </Link>
              ) : (
                <p className="text-sm font-semibold">{target.label || 'Reported item'}</p>
              )}
              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
                {target.subtitle || 'Details not available.'}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                Reported by {report.reporter?.name || 'Member'}
              </p>
            </div>
          </div>

          {report.details && (
            <p className="mt-3 rounded-2xl bg-bone/60 px-3 py-2 text-xs leading-5 text-ink/75">
              «{report.details}»
            </p>
          )}

          {report.resolutionNote && (
            <p className="mt-2 text-[11px] text-muted">Moderator's note: {report.resolutionNote}</p>
          )}
        </div>

        <div className="flex flex-wrap items-start gap-2 sm:w-48 sm:flex-col">
          {isOpen ? (
            <>
              {report.targetType === 'listing' && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={target.hidden ? Eye : EyeOff}
                  loading={busy === `${report.id}:${target.hidden ? 'restore_listing' : 'hide_listing'}`}
                  onClick={() =>
                    onAct(
                      report,
                      'resolved',
                      target.hidden ? 'restore_listing' : 'hide_listing',
                      target.hidden ? 'Listing restored.' : 'Listing hidden.'
                    )
                  }
                >
                  {target.hidden ? 'Restore Listing' : 'Hide Listing'}
                </Button>
              )}

              {report.targetType === 'review' && (
                <Button
                  variant="danger"
                  size="sm"
                  icon={Trash2}
                  loading={busy === `${report.id}:remove_review`}
                  onClick={() =>
                    onAct(report, 'resolved', 'remove_review', 'Review removed.')
                  }
                >
                  Remove Review
                </Button>
              )}

              <Button
                variant="dark"
                size="sm"
                icon={Check}
                loading={busy === `${report.id}:resolved`}
                onClick={() => onAct(report, 'resolved', 'none', 'Report resolved.')}
              >
                Resolve Report
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={X}
                loading={busy === `${report.id}:dismissed`}
                onClick={() => onAct(report, 'dismissed', 'none', 'Report dismissed.')}
              >
                Dismiss
              </Button>
            </>
          ) : (
            <div className="rounded-2xl bg-bone/60 px-3 py-2 text-xs text-muted">
              <p className="font-medium text-ink">{REPORT_STATUS[report.status] || report.status}</p>
              <p className="mt-1">
                {report.resolvedAt
                  ? `Closed on ${formatDate(report.resolvedAt, { short: true })}`
                  : 'No resolution date'}
              </p>
              {report.targetType === 'listing' && target.hidden && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Eye}
                  className="mt-2 w-full"
                  loading={busy === `${report.id}:restore_listing`}
                  onClick={() =>
                    onAct(
                      report,
                      report.status,
                      'restore_listing',
                      'Listing restored.'
                    )
                  }
                >
                  Restore Listing
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
