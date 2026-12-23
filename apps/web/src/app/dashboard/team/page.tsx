'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Lock, Pencil, Plus, ShieldCheck, X } from 'lucide-react';
import { getRolePermissions, type StaffAssignableRole } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ReadOnlyRoleBanner } from '@/components/dashboard/read-only-role-banner';
import { CfPasswordInput } from '@/components/ui/cf-password-input';
import { CfSelect } from '@/components/ui/cf-select';
import { SkeletonBox } from '@/components/ui/skeletons';
import { ApiError } from '@/lib/api-client';
import { DEMO_TENANT_SLUG } from '@/lib/onboarding';
import type { StaffUserItem } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

const ROLE_META: Record<
  StaffUserItem['role'],
  { label: string; description: string; badgeClass: string }
> = {
  OWNER: {
    label: 'Dueño (OWNER)',
    description: 'Acceso completo al negocio, configuración y gestión de equipo.',
    badgeClass:
      'border-[var(--cf-accent)]/30 bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]',
  },
  ADMIN: {
    label: 'Administrador',
    description: 'Gestiona catálogo, horarios, equipo, clientes, citas y analíticas.',
    badgeClass:
      'border-[var(--cf-emerald)]/30 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]',
  },
  RECEPTIONIST: {
    label: 'Recepción',
    description: 'Agenda/reprograma citas, gestiona clientes y lista de espera.',
    badgeClass:
      'border-[var(--cf-solar)]/30 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]',
  },
  SPECIALIST: {
    label: 'Especialista',
    description: 'Solo ve su propia agenda, sus horarios y sus estadísticas económicas.',
    badgeClass:
      'border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)]',
  },
};

export default function DashboardTeamPage() {
  const { user, tenant, request } = useAuth();
  const { canManageTeam: canManage } = getRolePermissions(user?.role);
  const isDemoTenant = tenant?.slug === DEMO_TENANT_SLUG;
  const canEditMembers = canManage && !isDemoTenant;

  const [members, setMembers] = useState<StaffUserItem[]>([]);
  const [loading, setLoading] = useState(true);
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
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const usersData = await request<StaffUserItem[]>('/users');
      setMembers(usersData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar el equipo.');
    } finally {
      setLoading(false);
    }
  }, [canManage, request]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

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
      setFeedback('Miembro administrativo creado correctamente.');
      await loadTeam();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos crear el usuario.');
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
      setFeedback('Permisos y datos del usuario actualizados.');
      await loadTeam();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos actualizar el usuario.');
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
            Acceso restringido
          </h1>
          <p className="mt-1 text-sm text-[var(--cf-ink-2)]">
            Solo los usuarios con rol OWNER o ADMIN pueden administrar cuentas del equipo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">Accesos administrativos</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            Equipo, roles y credenciales
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            Crea cuentas de administrador y recepción. Los especialistas se crean junto con su
            horario en{' '}
            <Link href="/dashboard/specialists" className="text-[var(--cf-accent)] hover:underline">
              Especialistas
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
            <span>Agregar admin o recepción</span>
          </button>
        ) : null}
      </div>

      {isDemoTenant ? (
        <ReadOnlyRoleBanner message="Entorno demo protegido: la creación, edición y cambio de credenciales de usuarios están deshabilitados en Clínica Aura." />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Cuentas totales
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
            Activas
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.active}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Dueño / Admins
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.admins}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Recepción / Especialistas
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.staff}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {(Object.entries(ROLE_META) as Array<[StaffUserItem['role'], (typeof ROLE_META)['OWNER']]>).map(
          ([roleKey, meta]) => (
            <div
              key={roleKey}
              className="rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4 text-xs"
            >
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <p className="mt-2 leading-relaxed text-[var(--cf-ink-2)]">{meta.description}</p>
            </div>
          ),
        )}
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
                <th className="px-4 py-3 font-medium">Miembro</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Especialista vinculado</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 text-right font-medium">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cf-border)]">
              {members.map((member) => {
                const roleMeta = ROLE_META[member.role];
                return (
                  <tr key={member.id} className="hover:bg-[var(--cf-surface-2)]/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--cf-ink)]">{member.fullName}</p>
                      <p className="font-mono text-xs text-[var(--cf-ink-3)]">{member.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${roleMeta.badgeClass}`}
                      >
                        {roleMeta.label}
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
                        {member.isActive ? 'Activo' : 'Suspendido'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {member.role === 'OWNER' ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--cf-ink-3)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Principal
                        </span>
                      ) : member.role === 'SPECIALIST' ? (
                        <Link
                          href="/dashboard/specialists"
                          className="inline-flex items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--cf-ink-2)] hover:border-[var(--cf-accent)] hover:text-[var(--cf-ink)]"
                        >
                          Gestionar en Especialistas
                        </Link>
                      ) : !canEditMembers ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--cf-ink-3)]">
                          <Lock className="h-3 w-3" />
                          Protegida
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Editar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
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
          <h2 id="create-member-title" className="font-display text-lg font-semibold text-[var(--cf-ink)]">
            Agregar administrador o recepción
          </h2>
          <button
            type="button"
            aria-label="Cerrar diálogo"
            onClick={() => createDialogRef.current?.close()}
            className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Nombre completo
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Ej. Valeria Gómez"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Correo de acceso
            </label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              placeholder="recepcion@tunegocio.com"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Contraseña temporal (mín. 8)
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
              Rol asignado
            </label>
            <CfSelect
              ariaLabel="Rol asignado"
              value={newRole}
              onChange={(nextValue) =>
                setNewRole(nextValue as Exclude<StaffAssignableRole, 'SPECIALIST'>)
              }
              options={[
                {
                  value: 'RECEPTIONIST',
                  label: 'Recepción',
                  description: 'Citas, clientes y lista de espera',
                  dotColor: 'var(--cf-solar)',
                },
                {
                  value: 'ADMIN',
                  label: 'Administrador',
                  description: 'Gestión total del negocio',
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
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
            >
              {saving ? 'Creando...' : 'Crear miembro'}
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
          <h2 id="edit-member-title" className="font-display text-lg font-semibold text-[var(--cf-ink)]">
            Editar miembro administrativo
          </h2>
          <button
            type="button"
            aria-label="Cerrar diálogo"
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
                Nombre completo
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
                Rol
              </label>
              <CfSelect
                ariaLabel="Rol del miembro"
                value={editRole}
                onChange={(nextValue) =>
                  setEditRole(nextValue as Exclude<StaffAssignableRole, 'SPECIALIST'>)
                }
                options={[
                  {
                    value: 'RECEPTIONIST',
                    label: 'Recepción',
                    description: 'Citas, clientes y lista de espera',
                    dotColor: 'var(--cf-solar)',
                  },
                  {
                    value: 'ADMIN',
                    label: 'Administrador',
                    description: 'Gestión total del negocio',
                    dotColor: 'var(--cf-emerald)',
                  },
                ]}
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                Nueva contraseña (dejar vacío para mantener)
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
              Cuenta activa (si la desactivas se cierran sus sesiones)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => editDialogRef.current?.close()}
                className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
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
