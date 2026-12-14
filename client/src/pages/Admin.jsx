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
  { value: 'open', label: 'مفتوحين' },
  { value: 'resolved', label: 'محلولين' },
  { value: 'dismissed', label: 'متجاهلين' },
  { value: 'all', label: 'الكل' },
];

const CATEGORY_FILTERS = [
  { value: 'pending', label: 'في الانتظار' },
  { value: 'approved', label: 'مقبول' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'all', label: 'الكل' },
];

const TABS = [
  { key: 'reports', label: 'البلاغات', icon: Flag },
  { key: 'members', label: 'الأعضاء', icon: Users },
  { key: 'categories', label: 'الأنواع', icon: Sparkles },
  { key: 'emails', label: 'الإيميلات', icon: Mail },
];

const ADMIN_TAB = { key: 'admins', label: 'الأدمن', icon: Crown };

const REPORT_STATUS = {
  open: 'مفتوح',
  resolved: 'محلول',
  dismissed: 'متجاهل',
};

const REQUEST_STATUS = {
  pending: 'في الانتظار',
  approved: 'مقبول',
  rejected: 'مرفوض',
};

const PERMISSION_LABELS = {
  stats: 'أرقام عامة',
  reports: 'البلاغات والإشراف',
  members: 'دليل الأعضاء',
  categories: 'طلبات الأنواع',
  emails: 'صندوق الإيميلات',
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
    setError(failure ? failure.reason?.message || 'ما نجّمناش نحمّلو لوحة الإشراف.' : '');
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
          title="للأدمن فقط"
          description="البلاصة هذي لفريق الثقة والأمان في HobbyShare."
          action={
            <Link to="/" className={buttonClass('dark', 'md')}>
              رجّع للرئيسية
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
            ? 'تحيّد بعد مراجعة الإشراف.'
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
          ? `«${request.name}» ولّى متوفّر في اختيار الأنواع.`
          : `«${request.name}» ترفض.`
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
      toast.success(`${data.admin.name} ولّى ينجم يفتح لوحة الإشراف.`);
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
      toast.success(`${admin.name}: ${PERMISSION_LABELS[key]} ${next[key] ? 'مفعّل' : 'مطفي'}.`);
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
        toast.success(`إيميل تجربة تبعث لـ ${result.to} عبر ${result.provider}.`);
      } else {
        toast.error(result.error || `الإرسال ما نجحش (${result.status || 'فشل'}).`);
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
      toast.success(`${admin.name} رجع حساب عضو عادي.`);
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
          <span className="eyebrow">الثقة والأمان</span>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            لوحة الإشراف
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            راجع البلاغات، راقب الإعلانات وخلّي السوق صحيح.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium">
          <ShieldCheck size={14} />
          داخل بحساب {user?.name}
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-danger/20 bg-danger-soft/50 px-4 py-3">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            عاود جرّب
          </Button>
        </div>
      )}

      {can('stats') && (
        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {loading && !stats
            ? [0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-24 rounded-2xl" />)
            : stats && (
                <>
                  <StatCard icon={Users} label="الأعضاء" value={stats.users} note={`+${stats.newUsers} هذا الأسبوع`} />
                  <StatCard
                    icon={Package}
                    label="إعلانات نشطة"
                    value={stats.activeListings}
                    note={`${stats.listings} الكل`}
                  />
                  <StatCard
                    icon={CalendarCheck2}
                    label="كراءات نشطة"
                    value={stats.activeBookings}
                    note={`${stats.bookings} من البداية`}
                  />
                  <StatCard
                    icon={Flag}
                    label="بلاغات مفتوحة"
                    value={stats.openReports}
                    note={stats.openReports ? 'لازم متابعة' : 'كل شي واضح'}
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
          حسابك كأدمن ما عندو حتى قسم مفعّل. اطلب من صاحب الموقع يعطيك الصلاحيات.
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
              title={filter === 'open' ? 'ما فمّاش بلاغات مفتوحة' : 'ما فمّاش شي في العرض هذا'}
              description="كي الأعضاء يبلّغو على إعلانات، بروفايلات ولا تقييمات، يظهرو هنا."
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
              placeholder="قلّب على الأعضاء بالاسم، الإيميل ولا المدينة"
              className="input-base ps-10"
            />
          </div>

          <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
            {!filteredUsers.length ? (
              <p className="px-5 py-10 text-center text-sm text-muted">ما فمّاش عضو يطابق البحث.</p>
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
                          {member.role === 'owner' ? 'صاحب الموقع' : 'أدمن'}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-muted">
                      {member.email} · {member.location?.city || 'بلا مدينة'} · انضم{' '}
                      {formatDate(member.createdAt, { short: true })}
                    </p>
                  </div>
                  <div className="text-end text-xs text-muted">
                    <p className="font-display text-base font-semibold text-ink">
                      {member.listingCount}
                    </p>
                    <p>إعلانات</p>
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
            الأعضاء ينجمو يطلبوا نوع ناقص من فورم الإعلان. كيف تقبل طلب، يزيد في كل اختيارات الأنواع
            ويوصّل إشعار للعضو؛ كيف ترفض، الكاطالوغ يبقى كيف ما هو.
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
              title={categoryFilter === 'pending' ? 'ما فمّاش طلبات أنواع' : 'ما فمّاش شي في العرض هذا'}
              description="كي صاحب حاجة يطلب نوع جديد، يظهر هنا للمراجعة."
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
                          طلبه {request.requester?.name || 'عضو ما نعرفوهش'}
                          {request.requester?.email ? ` · ${request.requester.email}` : ''}
                        </p>

                        {request.note && (
                          <p className="mt-2 rounded-xl bg-bone/70 px-3 py-2 text-xs leading-5 text-ink/75">
                            {request.note}
                          </p>
                        )}

                        {request.status !== 'pending' && request.reviewedAt && (
                          <p className="mt-2 text-[11px] text-muted">
                            راجعه {request.reviewer?.name || 'أدمن'} ·{' '}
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
                            اقبل
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            icon={X}
                            disabled={busy === busyKey}
                            onClick={() => actCategory(request, 'rejected')}
                          >
                            ارفض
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
              الإيميلات تعاود نفس إشعارات التطبيق وتحترم اختيار كل عضو. النقل الافتراضي يسجّل محلّيًا؛
              حطّ <code>EMAIL_TRANSPORT=gmail</code> (ولا <code>mailjet</code> / <code>brevo</code> /{' '}
              <code>resend</code>) مع المفاتيح المناسبة باش يتبعث فعلاً. Gmail يبعث من عنوانك بلا
              دومين.
            </p>
            <Button
              variant="dark"
              size="sm"
              className="shrink-0"
              disabled={busy === 'email:test'}
              onClick={testEmail}
            >
              <Mail size={14} />
              {busy === 'email:test' ? 'نبعثو…' : 'ابعث إيميل تجربة'}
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
              title="ما فمّاش إيميلات للتوّ"
              description="طلبات الكراء، الرسائل، التقييمات وتحديثات الإشراف يظهرو هنا كي يتبعثو."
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
                    لـ {email.recipientName ? `${email.recipientName} · ` : ''}
                    {email.to} · عبر {email.provider}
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
            انت صاحب الموقع. انت وحدك تنجم تزيد ولا تحيّد أدمن وتغيّر الأقسام اللي ينجمو
            يستعملوها. الأدمن ما ينجمش يرقّي روحو ولا يمسّ التاب هذا.
          </div>

          <form onSubmit={addAdmin} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={adminEmail}
              onChange={(event) => setAdminEmail(event.target.value)}
              placeholder="member@example.com — لازم يكون عندو حساب للتوّ"
              className="input-base flex-1"
            />
            <Button type="submit" variant="dark" disabled={busy === 'admin:add' || !adminEmail.trim()}>
              <UserPlus size={15} />
              {busy === 'admin:add' ? 'نزيدو…' : 'زيد أدمن'}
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
                          {isOwnerRow ? 'صاحب الموقع' : 'أدمن'}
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
                        حيّد
                      </Button>
                    )}
                  </div>

                  {isOwnerRow ? (
                    <p className="mt-3 text-[11px] text-muted">
                      صلاحيات كاملة على كل الأقسام. الحساب هذا ما ينجمش يتحيّد ولا يتقيّد.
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
                alt={target.label || 'الحاجة المبلّغ عليها'}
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
                  {target.label || 'الحاجة المبلّغ عليها'}
                </Link>
              ) : (
                <p className="text-sm font-semibold">{target.label || 'الحاجة المبلّغ عليها'}</p>
              )}
              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
                {target.subtitle || 'تفاصيل الحاجة مش متوفرة.'}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                بلّغ عليه {report.reporter?.name || 'عضو'}
              </p>
            </div>
          </div>

          {report.details && (
            <p className="mt-3 rounded-2xl bg-bone/60 px-3 py-2 text-xs leading-5 text-ink/75">
              «{report.details}»
            </p>
          )}

          {report.resolutionNote && (
            <p className="mt-2 text-[11px] text-muted">ملاحظة المشرف: {report.resolutionNote}</p>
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
                      target.hidden ? 'الإعلان رجع.' : 'الإعلان تخبّى.'
                    )
                  }
                >
                  {target.hidden ? 'رجّع الإعلان' : 'خبّي الإعلان'}
                </Button>
              )}

              {report.targetType === 'review' && (
                <Button
                  variant="danger"
                  size="sm"
                  icon={Trash2}
                  loading={busy === `${report.id}:remove_review`}
                  onClick={() =>
                    onAct(report, 'resolved', 'remove_review', 'التقييم تحيّد.')
                  }
                >
                  حيّد التقييم
                </Button>
              )}

              <Button
                variant="dark"
                size="sm"
                icon={Check}
                loading={busy === `${report.id}:resolved`}
                onClick={() => onAct(report, 'resolved', 'none', 'البلاغ تحلّ.')}
              >
                حلّ البلاغ
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={X}
                loading={busy === `${report.id}:dismissed`}
                onClick={() => onAct(report, 'dismissed', 'none', 'البلاغ تجاهل.')}
              >
                تجاهل
              </Button>
            </>
          ) : (
            <div className="rounded-2xl bg-bone/60 px-3 py-2 text-xs text-muted">
              <p className="font-medium text-ink">{REPORT_STATUS[report.status] || report.status}</p>
              <p className="mt-1">
                {report.resolvedAt
                  ? `تسدّ ${formatDate(report.resolvedAt, { short: true })}`
                  : 'بلا تاريخ حلّ'}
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
                      'الإعلان رجع.'
                    )
                  }
                >
                  رجّع الإعلان
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
