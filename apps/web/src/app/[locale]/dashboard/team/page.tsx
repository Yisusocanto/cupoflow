'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Lock, Pencil, Plus, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getRolePermissions, type StaffAssignableRole } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ReadOnlyRoleBanner } from '@/components/dashboard/read-only-role-banner';
import { CfPasswordInput } from '@/components/ui/cf-password-input';
import { CfSelect } from '@/components/ui/cf-select';
import { SkeletonBox } from '@/components/ui/skeletons';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { isDemoTenantSlug } from '@/lib/onboarding';
import type { StaffUserItem } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

const ROLE_BADGES: Record<StaffUserItem['role'], string> = {
  OWNER: 'border-[var(--cf-accent)]/30 bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]',
  ADMIN: 'border-[var(--cf-emerald)]/30 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]',
  RECEPTIONIST: 'border-[var(--cf-solar)]/30 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]',
  SPECIALIST: 'border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)]',
};

const ROLE_KEYS: readonly StaffUserItem['role'][] = ['OWNER', 'ADMIN', 'RECEPTIONIST', 'SPECIALIST'];

export default function DashboardTeamPage() {
  const t = useTranslations('dashboard.team');
  const { user, tenant, request } = useAuth();
  const { canManageTeam: canManage } = getRolePermissions(user?.role);
  const isDemoTenant = isDemoTenantSlug(tenant?.slug);
  const canEditMembers = canManage && !isDemoTenant;

  const [members, setMembers] = useState<StaffUserItem[]>([]);
  const [loading, setLoading] = useState(canManage);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const createDialogRef = useRef<HTMLDialogElement | null>(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Exclude<StaffAssignableRole, 'SPECIALIST'>>('RECEPTIONIST');

  const editDialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingMember, setEditingMember] = useState<StaffUserItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<Exclude<StaffAssignableRole, 'SPECIALIST'>>('RECEPTIONIST');
  const [editActive, setEditActive] = useState(true);
  const [editPassword, setEditPassword] = useState('');

  const loadTeam = useCallback(async () => {
    if (!canManage) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const usersData = await request<StaffUserItem[]>('/users');
      setMembers(usersData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('loadError'));
    } finally {
      setLoading(false);
    }
  }, [canManage, request, t]);

  useEffect(() => {
    if (!canManage) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const usersData = await request<StaffUserItem[]>('/users');
        if (!active) return;
        setMembers(usersData);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t('loadError'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [canManage, request, t]);

  const stats = useMemo(() => {
    const active = members.filter((m) => m.isActive).length;
    const admins = members.filter((m) => m.role === 'OWNER' || m.role === 'ADMIN').length;
    const staff = members.filter(
      (m) => m.role === 'RECEPTIONIST' || m.role === 'SPECIALIST',
    ).length;
    return { total: members.length, active, admins, staff };
  }, [members]);

  const openCreateModal = () => {
    if (!canEditMembers) {
      return;
    }
    setNewName('');
    setNewEmail('');
    setNewPassword('');
    setNewRole('RECEPTIONIST');
    setError(null);
    createDialogRef.current?.showModal();
  };

  const openEditModal = (member: StaffUserItem) => {
    if (!canEditMembers || member.role === 'OWNER' || member.role === 'SPECIALIST') {
      return;
    }
    setEditingMember(member);
    setEditName(member.fullName);
    setEditRole(member.role);
    setEditActive(member.isActive);
    setEditPassword('');
    setError(null);
    editDialogRef.current?.showModal();
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditMembers) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request('/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
        }),
      });
      createDialogRef.current?.close();
      setFeedback(t('createdNotice'));
      await loadTeam();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('createError'));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditMembers || !editingMember) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/users/${editingMember.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editName,
          role: editRole,
          isActive: editActive,
          ...(editPassword.trim() ? { password: editPassword.trim() } : {}),
        }),
      });
      editDialogRef.current?.close();
      setEditingMember(null);
      setFeedback(t('updatedNotice'));
      await loadTeam();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('updateError'));
    } finally {
      setSaving(false);
    }
  };

  if (!canManage) {
    return (
      <div className="cf-plate flex items-start gap-3 rounded-[22px] border border-[var(--cf-border)] p-6">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cf-solar)]" />
        <div>
          <h1 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
            {t('restrictedTitle')}
          </h1>
          <p className="mt-1 text-sm text-[var(--cf-ink-2)]">{t('restrictedBody')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">{t('kicker')}</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            {t('subtitlePrefix')}
            <Link href="/dashboard/specialists" className="text-[var(--cf-accent)] hover:underline">
              {t('subtitleLink')}
            </Link>
            .
          </p>
        </div>

        {canEditMembers ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>{t('newMember')}</span>
          </button>
        ) : null}
      </div>

      {isDemoTenant ? (
        <ReadOnlyRoleBanner
          message={t('demoBanner', { tenantName: tenant?.name ?? 'CupoFlow Demo' })}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('statTotal')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
            {t('statActive')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.active}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('statAdmins')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.admins}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('statStaff')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.staff}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {ROLE_KEYS.map((roleKey) => (
          <div
            key={roleKey}
            className="rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4 text-xs"
          >
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${ROLE_BADGES[roleKey]}`}
            >
              {t(`roles.${roleKey}.label`)}
            </span>
            <p className="mt-2 leading-relaxed text-[var(--cf-ink-2)]">
              {t(`roles.${roleKey}.description`)}
            </p>
          </div>
        ))}
      </div>

      {error ? (
        <div className="rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-sm text-[var(--cf-emerald)]">
          {feedback}
        </div>
      ) : null}

      <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }, (_, idx) => (
              <SkeletonBox key={idx} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
              <tr>
                <th className="px-4 py-3 font-medium">{t('colMember')}</th>
                <th className="px-4 py-3 font-medium">{t('colRole')}</th>
                <th className="px-4 py-3 font-medium">{t('colLinked')}</th>
                <th className="px-4 py-3 font-medium">{t('colStatus')}</th>
                <th className="px-4 py-3 text-right font-medium">{t('colAction')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cf-border)]">
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-[var(--cf-surface-2)]/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--cf-ink)]">{member.fullName}</p>
                    <p className="font-mono text-xs text-[var(--cf-ink-3)]">{member.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${ROLE_BADGES[member.role]}`}
                    >
                      {t(`roles.${member.role}.label`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--cf-ink-2)]">
                    {member.specialist ? member.specialist.name : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                        member.isActive
                          ? 'border-[var(--cf-emerald)]/30 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                          : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-3)]'
                      }`}
                    >
                      {member.isActive ? t('active') : t('suspended')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {member.role === 'OWNER' ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--cf-ink-3)]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {t('primary')}
                      </span>
                    ) : member.role === 'SPECIALIST' ? (
                      <Link
                        href="/dashboard/specialists"
                        className="inline-flex items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--cf-ink-2)] hover:border-[var(--cf-accent)] hover:text-[var(--cf-ink)]"
                      >
                        {t('manageInSpecialists')}
                      </Link>
                    ) : !canEditMembers ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--cf-ink-3)]">
                        <Lock className="h-3 w-3" />
                        {t('protected')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEditModal(member)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{t('edit')}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {canEditMembers ? (
        <>
          <dialog
            ref={createDialogRef}
            closedby="any"
            aria-labelledby="create-member-title"
            className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
          >
            <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
              <h2
                id="create-member-title"
                className="font-display text-lg font-semibold text-[var(--cf-ink)]"
              >
                {t('createModalTitle')}
              </h2>
              <button
                type="button"
                aria-label={t('closeDialogAria')}
                onClick={() => createDialogRef.current?.close()}
                className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                  {t('fullNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder={t('fullNamePlaceholder')}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                  {t('emailLabel')}
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder={t('emailPlaceholder')}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                  {t('passwordLabel')}
                </label>
                <CfPasswordInput
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] py-2 pl-3 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                  {t('roleLabel')}
                </label>
                <CfSelect
                  ariaLabel={t('roleAria')}
                  value={newRole}
                  onChange={(nextValue) =>
                    setNewRole(nextValue as Exclude<StaffAssignableRole, 'SPECIALIST'>)
                  }
                  options={[
                    {
                      value: 'RECEPTIONIST',
                      label: t('roleOptReception'),
                      description: t('roleOptReceptionDesc'),
                      dotColor: 'var(--cf-solar)',
                    },
                    {
                      value: 'ADMIN',
                      label: t('roleOptAdmin'),
                      description: t('roleOptAdminDesc'),
                      dotColor: 'var(--cf-emerald)',
                    },
                  ]}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => createDialogRef.current?.close()}
                  className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
                >
                  {saving ? t('creating') : t('createSubmit')}
                </button>
              </div>
            </form>
          </dialog>

          <dialog
            ref={editDialogRef}
            closedby="any"
            aria-labelledby="edit-member-title"
            className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
          >
            <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
              <h2
                id="edit-member-title"
                className="font-display text-lg font-semibold text-[var(--cf-ink)]"
              >
                {t('editModalTitle')}
              </h2>
              <button
                type="button"
                aria-label={t('closeDialogAria')}
                onClick={() => editDialogRef.current?.close()}
                className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editingMember ? (
              <form onSubmit={handleUpdate} className="mt-5 space-y-4">
                <p className="font-mono text-xs text-[var(--cf-ink-3)]">{editingMember.email}</p>

                <div>
                  <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                    {t('fullNameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                    {t('editRoleLabel')}
                  </label>
                  <CfSelect
                    ariaLabel={t('editRoleAria')}
                    value={editRole}
                    onChange={(nextValue) =>
                      setEditRole(nextValue as Exclude<StaffAssignableRole, 'SPECIALIST'>)
                    }
                    options={[
                      {
                        value: 'RECEPTIONIST',
                        label: t('roleOptReception'),
                        description: t('roleOptReceptionDesc'),
                        dotColor: 'var(--cf-solar)',
                      },
                      {
                        value: 'ADMIN',
                        label: t('roleOptAdmin'),
                        description: t('roleOptAdminDesc'),
                        dotColor: 'var(--cf-emerald)',
                      },
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                    {t('newPasswordOptional')}
                  </label>
                  <CfPasswordInput
                    minLength={8}
                    value={editPassword}
                    onChange={(event) => setEditPassword(event.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] py-2 pl-3 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[var(--cf-ink-2)]">
                  <input
                    type="checkbox"
                    checked={editActive}
                    onChange={(event) => setEditActive(event.target.checked)}
                  />
                  {t('activeCheck')}
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => editDialogRef.current?.close()}
                    className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
                  >
                    {saving ? t('saving') : t('saveChanges')}
                  </button>
                </div>
              </form>
            ) : null}
          </dialog>
        </>
      ) : null}
    </div>
  );
}
