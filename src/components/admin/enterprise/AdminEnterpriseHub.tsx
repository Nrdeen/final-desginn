import { StyledSelect } from '../../StyledSelect';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Shield } from 'lucide-react';
import type { AdminUserSummary } from '../../../types/marketplace';
import { useI18n } from '../../../lib/i18n';
import { adminEnterpriseApi, type EnterpriseStaffRow } from '../../../lib/admin-enterprise-api';
import { roleLabel, staffStatusLabel } from './enterpriseRoleLabels';

type TabId =
  | 'overview'
  | 'admins'
  | 'roles'
  | 'permissions'
  | 'invites'
  | 'sessions'
  | 'activity'
  | 'security';

const TABS: TabId[] = [
  'overview',
  'admins',
  'roles',
  'permissions',
  'invites',
  'sessions',
  'activity',
  'security',
];

export function AdminEnterpriseHub({
  adminUsers,
  allUsers = [],
}: {
  adminUsers: AdminUserSummary[];
  allUsers?: AdminUserSummary[];
}) {
  const { isEn } = useI18n();
  const t = useCallback((ar: string, en: string) => (isEn ? en : ar), [isEn]);

  const [tab, setTab] = useState<TabId>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [me, setMe] = useState<{ staffRole: string; permissions: string[] } | null>(null);
  const [staff, setStaff] = useState<EnterpriseStaffRow[]>([]);
  const [roles, setRoles] = useState<Array<{ id: string; permissions: string[] | ['*'] }>>([]);
  const [audit, setAudit] = useState<Array<Record<string, unknown>>>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [sessions, setSessions] = useState<Array<{ id: string; lastSeenAt: string; expiresAt: string }>>([]);
  const [provisionUserId, setProvisionUserId] = useState('');
  const [provisionRole, setProvisionRole] = useState('read_only_analyst');
  const [inviteFlag, setInviteFlag] = useState(true);
  const [msg, setMsg] = useState('');
  const [editRole, setEditRole] = useState<Record<string, string>>({});
  const [resetPwUserId, setResetPwUserId] = useState('');
  const [resetPwValue, setResetPwValue] = useState('');
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferTotp, setTransferTotp] = useState('');
  const [mfaTokenInput, setMfaTokenInput] = useState('');
  const [mfaSetupHint, setMfaSetupHint] = useState('');

  const canManage = me?.permissions.includes('*') || me?.permissions.includes('staff:manage');
  const canSessions =
    me?.permissions.includes('*') ||
    me?.permissions.includes('sessions:read') ||
    me?.permissions.includes('sessions:revoke');

  const userById = useMemo(() => {
    const map = new Map<string, AdminUserSummary>();
    for (const u of allUsers) map.set(u.id, u);
    for (const u of adminUsers) map.set(u.id, u);
    return map;
  }, [adminUsers, allUsers]);

  const staffDisplayName = useCallback(
    (userId: string) => {
      const u = userById.get(userId);
      if (u?.name) return u.name;
      if (u?.email) return u.email;
      if (u?.phone) return u.phone;
      return isEn ? 'Registered administrator' : 'مشرف مسجّل';
    },
    [userById, isEn]
  );

  const refresh = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [meRes, staffRes, rolesRes, auditRes] = await Promise.all([
        adminEnterpriseApi.me(),
        adminEnterpriseApi.listStaff(),
        adminEnterpriseApi.listRoles(),
        adminEnterpriseApi.listAudit(),
      ]);
      setMe(meRes);
      setStaff(staffRes.staff);
      setRoles(rolesRes.roles);
      setAudit(auditRes.events);
      setSelectedUserId((prev) => prev || staffRes.staff[0]?.userId || '');
    } catch (err) {
      setError((err as Error).message || t('تعذر التحميل', 'Load failed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const loadSessions = async (userId: string) => {
    if (!userId || !canSessions) return;
    try {
      const res = await adminEnterpriseApi.listSessions(userId);
      setSessions(res.sessions);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    if (tab === 'sessions' && selectedUserId) void loadSessions(selectedUserId);
  }, [tab, selectedUserId, canSessions]);

  const securityEvents = useMemo(
    () =>
      audit.filter((e) => {
        const type = String(e.eventType || '');
        return type.includes('mfa') || type.includes('staff') || type.includes('session');
      }),
    [audit]
  );

  const allPermissions = useMemo(() => {
    const set = new Set<string>();
    for (const r of roles) {
      for (const p of r.permissions) set.add(p);
    }
    return [...set].sort();
  }, [roles]);

  const provision = async () => {
    if (!canManage || !provisionUserId) return;
    setMsg('');
    try {
      await adminEnterpriseApi.provisionStaff({
        userId: provisionUserId,
        staffRole: provisionRole,
        mustChangePassword: inviteFlag,
      });
      setMsg(t('تمت إضافة المشرف', 'Administrator provisioned'));
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const tabLabel = (id: TabId) => {
    const map: Record<TabId, [string, string]> = {
      overview: ['نظرة عامة', 'Overview'],
      admins: ['المشرفون', 'Administrators'],
      roles: ['الأدوار', 'Roles'],
      permissions: ['مصفوفة الصلاحيات', 'Permissions'],
      invites: ['الدعوات', 'Invites'],
      sessions: ['الجلسات', 'Sessions'],
      activity: ['النشاط', 'Activity'],
      security: ['السجل الأمني', 'Security history'],
    };
    const pair = map[id];
    return t(pair[0], pair[1]);
  };

  return (
    <div className="space-y-4" data-testid="admin-enterprise-hub">
      <header className="border-b border-[var(--color-border)] pb-3">
        <h1 className="text-[18px] sm:text-[20px] font-bold text-[var(--color-ink)]">
          {t('إدارة المشرفين والصلاحيات', 'Administrators, roles & permissions')}
        </h1>
        <p className="text-[11.5px] text-[var(--color-muted)] mt-0.5">
          {t('النظام والهوية', 'System & identity')} · {t('RBAC مؤسسي', 'Enterprise RBAC')}
          {me ? ` · ${roleLabel(me.staffRole, isEn)}` : ''}
        </p>
      </header>

      <nav className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`px-3 py-2 rounded-lg text-sm font-bold ${
              tab === id
                ? 'bg-[var(--color-brand-brown,#4E3B29)] text-white'
                : 'text-[var(--color-muted)] hover:bg-[var(--color-cream)]'
            }`}
          >
            {tabLabel(id)}
          </button>
        ))}
      </nav>

      {error && (
        <p role="alert" className="text-sm font-semibold text-[var(--admin-neg)] bg-[var(--admin-neg-bg)] p-3 rounded-lg">
          {error}
        </p>
      )}
      {loading && !staff.length && (
        <p className="text-sm text-[var(--color-muted)] flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
          {t('جاري التحميل…', 'Loading…')}
        </p>
      )}

      {tab === 'overview' && me && (
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="mirbah-card p-4">
            <p className="text-xs text-[var(--color-muted)]">{t('مشرفون نشطون', 'Active staff')}</p>
            <p className="text-2xl font-bold tabular-nums">{staff.filter((s) => s.status === 'active').length}</p>
          </div>
          <div className="mirbah-card p-4">
            <p className="text-xs text-[var(--color-muted)]">{t('أدوار', 'Roles')}</p>
            <p className="text-2xl font-bold tabular-nums">{roles.length}</p>
          </div>
          <div className="mirbah-card p-4">
            <p className="text-xs text-[var(--color-muted)]">{t('أحداث تدقيق', 'Audit events')}</p>
            <p className="text-2xl font-bold tabular-nums">{audit.length}</p>
          </div>
        </div>
      )}

      {tab === 'admins' && (
        <div className="space-y-4">
          {canManage && (
            <div className="mirbah-card p-4 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Shield size={16} aria-hidden />
                {t('إضافة مشرف', 'Add administrator')}
              </h3>
              <div className="flex flex-wrap gap-2">
                <StyledSelect
                  className="w-full sm:w-auto border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm min-w-[12rem]"
                  value={provisionUserId}
                  onChange={(e) => setProvisionUserId(e.target.value)}
                >
                  <option value="">{t('اختر مستخدم إدارة', 'Select admin user')}</option>
                  {adminUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name || u.email || u.phone || t('مشرف مسجّل', 'Registered admin')}
                    </option>
                  ))}
                </StyledSelect>
                <StyledSelect
                  className="w-full sm:w-auto border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm"
                  value={provisionRole}
                  onChange={(e) => setProvisionRole(e.target.value)}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {roleLabel(r.id, isEn)}
                    </option>
                  ))}
                </StyledSelect>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={inviteFlag} onChange={(e) => setInviteFlag(e.target.checked)} />
                  {t('يجب تغيير كلمة المرور (دعوة)', 'Must change password (invite)')}
                </label>
                <button
                  type="button"
                  onClick={() => void provision()}
                  className="px-4 py-2 rounded-lg bg-[var(--color-brand-brown,#4E3B29)] text-white text-sm font-bold"
                >
                  {t('حفظ', 'Save')}
                </button>
              </div>
              {msg && <p className="text-sm text-[var(--admin-pos)]">{msg}</p>}
            </div>
          )}
          {/* Mobile staff cards */}
          <div className="md:hidden space-y-2.5">
            {staff.map((row) => (
                <div key={`mob-${row.userId}`} className="mirbah-card p-3.5 space-y-2.5 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--color-ink)] truncate">
                        {staffDisplayName(row.userId)}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[var(--color-muted)]">
                        <span>{staffStatusLabel(row.status, isEn)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t('التحقق الثنائي', 'MFA')}:{' '}
                          {row.mfaEnabled ? t('مفعّل', 'Yes') : t('غير مفعّل', 'No')}
                        </span>
                        {row.ownerProtected && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{t('مالك', 'Owner')}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <div>
                    {canManage && !row.ownerProtected ? (
                      <StyledSelect
                        className="w-full h-10 border border-[var(--color-border)] rounded-lg px-2.5 text-xs bg-[var(--color-surface)]"
                        value={editRole[row.userId] ?? row.staffRole}
                        onChange={(e) =>
                          setEditRole((prev) => ({ ...prev, [row.userId]: e.target.value }))
                        }
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {roleLabel(r.id, isEn)}
                          </option>
                        ))}
                      </StyledSelect>
                    ) : (
                      <p className="text-xs font-medium text-[var(--color-ink)]">
                        {roleLabel(row.staffRole, isEn)}
                      </p>
                    )}
                  </div>
                  {canManage && !row.ownerProtected && (
                    <div className="flex items-center gap-2 pt-1 border-t border-[var(--color-border)]">
                      <button
                        type="button"
                        className="flex-1 min-h-[38px] text-xs font-semibold px-3 rounded-lg border border-[var(--color-border)] cursor-pointer"
                        onClick={() =>
                          void adminEnterpriseApi
                            .updateStaff(row.userId, {
                              staffRole: editRole[row.userId] ?? row.staffRole,
                            })
                            .then(() => refresh())
                        }
                      >
                        {t('حفظ الدور', 'Save role')}
                      </button>
                      <button
                        type="button"
                        className="flex-1 min-h-[38px] text-xs font-semibold px-3 rounded-lg border border-[var(--color-border)] cursor-pointer"
                        onClick={() =>
                          void adminEnterpriseApi
                            .updateStaff(row.userId, {
                              status: row.status === 'active' ? 'suspended' : 'active',
                            })
                            .then(() => refresh())
                        }
                      >
                        {row.status === 'active'
                          ? t('تعليق', 'Suspend')
                          : t('تفعيل', 'Reactivate')}
                      </button>
                    </div>
                  )}
                </div>
            ))}
          </div>

          <div className="hidden md:block mirbah-card overflow-auto">
            <table className="w-full text-sm min-w-[520px]">
              <thead className="bg-[var(--color-cream)]">
                <tr>
                  <th className="p-2 text-start">{t('المستخدم', 'User')}</th>
                  <th className="p-2 text-start">{t('الدور', 'Role')}</th>
                  <th className="p-2 text-start">{t('الحالة', 'Status')}</th>
                  <th className="p-2 text-start">MFA</th>
                  <th className="p-2 text-start">{t('حماية', 'Protection')}</th>
                  {canManage && <th className="p-2 text-start">{t('إجراءات', 'Actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {staff.map((row) => (
                    <tr key={row.userId} className="border-t border-[var(--color-border)]">
                      <td className="p-2">{staffDisplayName(row.userId)}</td>
                      <td className="p-2">
                        {canManage && !row.ownerProtected ? (
                          <StyledSelect
                            className="border rounded px-2 py-1 text-xs"
                            value={editRole[row.userId] ?? row.staffRole}
                            onChange={(e) =>
                              setEditRole((prev) => ({ ...prev, [row.userId]: e.target.value }))
                            }
                          >
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {roleLabel(r.id, isEn)}
                              </option>
                            ))}
                          </StyledSelect>
                        ) : (
                          roleLabel(row.staffRole, isEn)
                        )}
                      </td>
                      <td className="p-2">{staffStatusLabel(row.status, isEn)}</td>
                      <td className="p-2">{row.mfaEnabled ? t('نعم', 'Yes') : t('لا', 'No')}</td>
                      <td className="p-2">{row.ownerProtected ? t('مالك', 'Owner') : '—'}</td>
                      {canManage && (
                        <td className="p-2 flex flex-wrap gap-1">
                          {!row.ownerProtected && (
                            <>
                              <button
                                type="button"
                                className="text-xs px-2 py-1 rounded border"
                                onClick={() =>
                                  void adminEnterpriseApi
                                    .updateStaff(row.userId, {
                                      staffRole: editRole[row.userId] ?? row.staffRole,
                                    })
                                    .then(() => refresh())
                                }
                              >
                                {t('حفظ الدور', 'Save role')}
                              </button>
                              <button
                                type="button"
                                className="text-xs px-2 py-1 rounded border"
                                onClick={() =>
                                  void adminEnterpriseApi
                                    .updateStaff(row.userId, {
                                      status: row.status === 'active' ? 'suspended' : 'active',
                                    })
                                    .then(() => refresh())
                                }
                              >
                                {row.status === 'active'
                                  ? t('تعليق', 'Suspend')
                                  : t('تفعيل', 'Reactivate')}
                              </button>
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <ul className="grid sm:grid-cols-2 gap-3">
          {roles.map((r) => (
            <li key={r.id} className="mirbah-card p-4">
              <p className="font-bold">{roleLabel(r.id, isEn)}</p>
              <p className="text-xs text-[var(--color-muted)] font-mono mt-1">{r.id}</p>
              <p className="text-xs mt-2 text-[var(--color-muted)]">
                {r.permissions[0] === '*'
                  ? t('كل الصلاحيات', 'All permissions')
                  : `${r.permissions.length} ${t('صلاحية', 'permissions')}`}
              </p>
            </li>
          ))}
        </ul>
      )}

      {tab === 'permissions' && (
        <>
          <div className="md:hidden space-y-2 max-h-[420px] overflow-y-auto">
            {allPermissions.map((perm) => {
              const grantedRoles = roles.filter((r) => {
                const perms = r.permissions as string[];
                return perms[0] === '*' || perms.includes(perm);
              });
              return (
                <div key={`mob-${perm}`} className="mirbah-card p-3 space-y-1.5">
                  <p className="font-mono text-xs font-semibold text-[var(--color-ink)] break-all">{perm}</p>
                  <p className="text-[11px] text-[var(--color-muted)]">
                    {grantedRoles.length > 0
                      ? grantedRoles.map((r) => roleLabel(r.id, isEn)).join(' · ')
                      : '—'}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="hidden md:block mirbah-card overflow-auto max-h-[420px]">
            <table className="w-full text-xs min-w-[640px]">
              <thead className="sticky top-0 bg-[var(--color-cream)]">
                <tr>
                  <th className="p-2 text-start">{t('الصلاحية', 'Permission')}</th>
                  {roles.map((r) => (
                    <th key={r.id} className="p-2 text-center font-mono">
                      {r.id.slice(0, 8)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allPermissions.map((perm) => (
                  <tr key={perm} className="border-t border-[var(--color-border)]">
                    <td className="p-2 font-mono">{perm}</td>
                    {roles.map((r) => {
                      const perms = r.permissions as string[];
                      const ok = perms[0] === '*' || perms.includes(perm);
                      return (
                        <td key={r.id} className="p-2 text-center">
                          {ok ? '✓' : '·'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'invites' && (
        <div className="mirbah-card p-4 text-sm space-y-2 max-w-2xl">
          <p>
            {t(
              'الدعوات تتم عبر تسعير مشرف موجود (دور admin في المنصة) مع staffRole و mustChangePassword. لا يوجد بريد خارجي في التطوير.',
              'Invites provision an existing platform admin user with staffRole and mustChangePassword. No external email in dev.'
            )}
          </p>
          <p className="text-[var(--color-muted)]">
            {t('استخدم تبويب المشرفون لإضافة دعوة.', 'Use the Administrators tab to send an invite.')}
          </p>
        </div>
      )}

      {tab === 'sessions' && canSessions && (
        <div className="space-y-3">
          <StyledSelect
            className="border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            {staff.map((s) => (
              <option key={s.userId} value={s.userId}>
                {staffDisplayName(s.userId)}
              </option>
            ))}
          </StyledSelect>
          <ul className="mirbah-card divide-y text-sm">
            {sessions.map((s) => (
              <li key={s.id} className="p-3 flex justify-between gap-2">
                <span className="font-mono">{s.id}</span>
                <span className="text-[var(--color-muted)] text-xs">{s.lastSeenAt}</span>
              </li>
            ))}
            {sessions.length === 0 && <li className="p-4 text-[var(--color-muted)]">{t('لا جلسات', 'No sessions')}</li>}
          </ul>
          {(me?.permissions.includes('*') || me?.permissions.includes('sessions:revoke')) && (
            <button
              type="button"
              className="px-4 py-2 rounded-lg border border-[var(--admin-neg)] text-[var(--admin-neg)] text-sm font-bold"
              onClick={() =>
                void adminEnterpriseApi.revokeAllSessions(selectedUserId).then(() => loadSessions(selectedUserId))
              }
            >
              {t('إلغاء كل الجلسات', 'Revoke all sessions')}
            </button>
          )}
        </div>
      )}

      {tab === 'activity' && (
        <ul className="mirbah-card max-h-96 overflow-auto divide-y text-sm">
          {audit.map((e) => (
            <li key={String(e.id)} className="p-3">
              <span className="font-mono text-xs text-[var(--color-muted)]">{String(e.eventType)}</span>
              <span className="block text-xs mt-1">{String(e.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}

      {tab === 'security' && (
        <div className="space-y-4">
          {canManage && (
            <div className="mirbah-card p-4 space-y-3 max-w-xl">
              <h3 className="font-bold text-sm">{t('إعادة تعيين كلمة مرور مشرف', 'Reset admin password')}</h3>
              <StyledSelect
                className="border rounded-lg px-3 py-2 text-sm w-full"
                value={resetPwUserId}
                onChange={(e) => setResetPwUserId(e.target.value)}
              >
                <option value="">{t('اختر مشرفاً', 'Select staff')}</option>
                {staff.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {staffDisplayName(s.userId)}
                  </option>
                ))}
              </StyledSelect>
              <input
                type="password"
                autoComplete="new-password"
                className="border rounded-lg px-3 py-2 text-sm w-full"
                placeholder={t('كلمة مرور مؤقتة (12+)', 'Temporary password (12+)')}
                value={resetPwValue}
                onChange={(e) => setResetPwValue(e.target.value)}
              />
              <button
                type="button"
                className="px-4 py-2 rounded-lg bg-[var(--color-brand-brown,#4E3B29)] text-white text-sm font-bold"
                onClick={() =>
                  void adminEnterpriseApi
                    .resetStaffPassword(resetPwUserId, resetPwValue)
                    .then(() => setMsg(t('تم وفرض تغيير كلمة المرور', 'Must-change-password set')))
                    .catch((err) => setError((err as Error).message))
                }
              >
                {t('إعادة التعيين وإلغاء الجلسات', 'Reset & revoke sessions')}
              </button>
            </div>
          )}
          <div className="mirbah-card p-4 space-y-3 max-w-xl">
            <h3 className="font-bold text-sm">{t('المصادقة الثنائية (MFA)', 'MFA enrollment')}</h3>
            <button
              type="button"
              className="px-4 py-2 rounded-lg border text-sm font-bold"
              onClick={() =>
                void adminEnterpriseApi.mfaSetup().then((res) => {
                  setMfaSetupHint(
                    isEn
                      ? `Dev setup started. Use test secret suffix from server response only in synthetic env.`
                      : `تم بدء الإعداد (تطوير).`
                  );
                  if (res.secretForSyntheticTestOnly) {
                    setMfaSetupHint(`Synthetic TOTP secret available in network tab for tests only.`);
                  }
                })
              }
            >
              {t('بدء إعداد MFA', 'Start MFA setup')}
            </button>
            <input
              className="border rounded-lg px-3 py-2 text-sm w-full font-mono"
              placeholder="000000"
              value={mfaTokenInput}
              onChange={(e) => setMfaTokenInput(e.target.value)}
            />
            <button
              type="button"
              className="px-4 py-2 rounded-lg border text-sm font-bold"
              onClick={() =>
                void adminEnterpriseApi
                  .mfaVerify(mfaTokenInput)
                  .then(() => {
                    setMsg(t('تم تفعيل MFA', 'MFA enabled'));
                    void refresh();
                  })
                  .catch((err) => setError((err as Error).message))
              }
            >
              {t('تأكيد الرمز', 'Verify token')}
            </button>
            {mfaSetupHint && <p className="text-xs text-[var(--color-muted)]">{mfaSetupHint}</p>}
          </div>
          {me?.staffRole === 'super_admin' && (
            <div className="mirbah-card p-4 space-y-3 max-w-xl" data-testid="ownership-transfer-panel">
              <h3 className="font-bold text-sm">{t('نقل ملكية المالك (تجريبي)', 'Ownership transfer (synthetic)')}</h3>
              <p className="text-xs text-[var(--color-muted)]">
                {t(
                  'محظور لحساب khaled.admin المحمي. يتطلب super_admin وMFA عند التفعيل.',
                  'Blocked for protected khaled.admin. Requires super_admin and MFA when enabled.'
                )}
              </p>
              <StyledSelect
                className="border rounded-lg px-3 py-2 text-sm w-full"
                value={transferTargetId}
                onChange={(e) => setTransferTargetId(e.target.value)}
              >
                <option value="">{t('المشرف المستلم', 'Target admin')}</option>
                {adminUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.id}
                  </option>
                ))}
              </StyledSelect>
              <input
                className="border rounded-lg px-3 py-2 text-sm w-full font-mono"
                placeholder={t('رمز MFA (إن وُجد)', 'MFA token if required')}
                value={transferTotp}
                onChange={(e) => setTransferTotp(e.target.value)}
              />
              <button
                type="button"
                className="px-4 py-2 rounded-lg border border-[var(--admin-neg)] text-[var(--admin-neg)] text-sm font-bold"
                onClick={() =>
                  void adminEnterpriseApi
                    .transferOwnership(transferTargetId, transferTotp)
                    .then(() => {
                      setMsg(t('تم نقل الملكية', 'Ownership transferred'));
                      void refresh();
                    })
                    .catch((err) => setError((err as Error).message))
                }
              >
                {t('نقل الملكية', 'Transfer ownership')}
              </button>
            </div>
          )}
          <ul className="mirbah-card max-h-96 overflow-auto divide-y text-sm">
            {securityEvents.map((e) => (
              <li key={String(e.id)} className="p-3">
                <strong>{String(e.eventType)}</strong>
                <span className="block text-xs text-[var(--color-muted)]">{String(e.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}