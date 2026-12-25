'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { getRolePermissions, resolveAppLocale } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ReadOnlyRoleBanner } from '@/components/dashboard/read-only-role-banner';
import { CfDateTimePicker } from '@/components/ui/cf-date-time-picker';
import { CfPasswordInput } from '@/components/ui/cf-password-input';
import { CfSelect } from '@/components/ui/cf-select';
import { CfTimePicker } from '@/components/ui/cf-time-picker';
import { SkeletonBox } from '@/components/ui/skeletons';
import { ApiError } from '@/lib/api-client';
import { formatCurrency, toIntlLocale } from '@/lib/format';
import { isDemoTenantSlug } from '@/lib/onboarding';
import type {
  ScheduleTemplateItem,
  StaffService,
  StaffSpecialist,
  StaffTimeOffBlock,
  StaffWorkingHour,
} from '@/lib/staff-api';

const WEEK_DAY_KEYS = [
  { dayOfWeek: 1, key: 'mon' },
  { dayOfWeek: 2, key: 'tue' },
  { dayOfWeek: 3, key: 'wed' },
  { dayOfWeek: 4, key: 'thu' },
  { dayOfWeek: 5, key: 'fri' },
  { dayOfWeek: 6, key: 'sat' },
  { dayOfWeek: 0, key: 'sun' },
] as const;

const COLOR_PRESETS = ['#1D5BF5', '#0D8A62', '#E85D1F', '#7C3AED', '#0369A1', '#C93545'];

type PageSection = 'specialists' | 'templates';
type SpecialistTab = 'profile' | 'services' | 'hours' | 'timeoff';

interface EditableHourBlock {
  dayOfWeek: number;
  startLocalTime: string;
  endLocalTime: string;
}

function buildStandardBlocks(): EditableHourBlock[] {
  return [
    ...[1, 2, 3, 4, 5].flatMap((dayOfWeek) => [
      { dayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' },
      { dayOfWeek, startLocalTime: '14:00', endLocalTime: '18:00' },
    ]),
    { dayOfWeek: 6, startLocalTime: '09:00', endLocalTime: '13:00' },
  ];
}

function copyMondayIntoWeekdays(blocks: readonly EditableHourBlock[]): EditableHourBlock[] {
  const mondayBlocks = blocks.filter((b) => b.dayOfWeek === 1);
  const weekendBlocks = blocks.filter((b) => b.dayOfWeek === 6 || b.dayOfWeek === 0);
  const copiedWeekdays = [1, 2, 3, 4, 5].flatMap((day) =>
    mondayBlocks.map((b) => ({
      dayOfWeek: day,
      startLocalTime: b.startLocalTime,
      endLocalTime: b.endLocalTime,
    })),
  );
  return [...copiedWeekdays, ...weekendBlocks];
}

interface CustomOverrideDraft {
  duration: string;
  buffer: string;
  priceDollars: string;
}

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

export default function DashboardSpecialistsPage() {
  const t = useTranslations('dashboard.specialists');
  const tDays = useTranslations('dashboard.weekdays');
  const locale = resolveAppLocale(useLocale());
  const intlLocale = toIntlLocale(locale);
  const { user, tenant, request } = useAuth();
  const { canManageSpecialists } = getRolePermissions(user?.role);
  const isDemoTenant = isDemoTenantSlug(tenant?.slug);
  const canManageAccounts = canManageSpecialists && !isDemoTenant;
  const currency = tenant?.currency ?? 'USD';

  const [section, setSection] = useState<PageSection>('specialists');
  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);
  const [services, setServices] = useState<StaffService[]>([]);
  const [templates, setTemplates] = useState<ScheduleTemplateItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SpecialistTab>('profile');
  const [selectedTemplateToApply, setSelectedTemplateToApply] = useState('');

  const [workingHours, setWorkingHours] = useState<EditableHourBlock[]>([]);
  const [timeOffBlocks, setTimeOffBlocks] = useState<StaffTimeOffBlock[]>([]);

  const [selectedTplId, setSelectedTplId] = useState<string>('new');
  const [tplName, setTplName] = useState('');
  const [tplDescription, setTplDescription] = useState('');
  const [tplBlocks, setTplBlocks] = useState<EditableHourBlock[]>(() => buildStandardBlocks());

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editColor, setEditColor] = useState('#1D5BF5');
  const [editActive, setEditActive] = useState(true);

  const [overrideDrafts, setOverrideDrafts] = useState<Record<string, CustomOverrideDraft>>({});

  const createDialogRef = useRef<HTMLDialogElement | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecTitle, setNewSpecTitle] = useState('');
  const [newSpecColor, setNewSpecColor] = useState('#1D5BF5');
  const [newSpecTemplateId, setNewSpecTemplateId] = useState('');
  const [newSpecServiceIds, setNewSpecServiceIds] = useState<string[]>([]);
  const [newSpecCreateAccount, setNewSpecCreateAccount] = useState(!isDemoTenant);
  const [newSpecEmail, setNewSpecEmail] = useState('');
  const [newSpecPassword, setNewSpecPassword] = useState('');

  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountActive, setAccountActive] = useState(true);

  const [timeOffStart, setTimeOffStart] = useState('');
  const [timeOffEnd, setTimeOffEnd] = useState('');
  const [timeOffReason, setTimeOffReason] = useState('');
  const [timeOffGlobal, setTimeOffGlobal] = useState(false);

  const fetchBase = useCallback(async () => {
    const [specsData, servicesData, templatesData] = await Promise.all([
      request<StaffSpecialist[]>('/specialists'),
      request<StaffService[]>('/services'),
      request<ScheduleTemplateItem[]>('/schedule-templates'),
    ]);
    return {
      specsData,
      activeServices: servicesData.filter((srv) => srv.isActive),
      templatesData,
    };
  }, [request]);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchBase();
      setSpecialists(result.specsData);
      setServices(result.activeServices);
      setTemplates(result.templatesData);
      setSelectedId((prev) => prev || result.specsData[0]?.id || '');
      setSelectedTemplateToApply((prev) => prev || result.templatesData[0]?.id || '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('loadError'));
    } finally {
      setLoading(false);
    }
  }, [fetchBase, t]);

  const fetchSpecialistDetails = useCallback(
    async (specId: string) => {
      const [hoursData, blocksData] = await Promise.all([
        request<StaffWorkingHour[]>(`/specialists/${specId}/working-hours`),
        request<StaffTimeOffBlock[]>('/time-off-blocks'),
      ]);
      return {
        hours: hoursData.map((block) => ({
          dayOfWeek: block.dayOfWeek,
          startLocalTime: block.startLocalTime,
          endLocalTime: block.endLocalTime,
        })),
        blocks: blocksData.filter(
          (block) => block.specialistId === null || block.specialistId === specId,
        ),
      };
    },
    [request],
  );

  const loadSpecialistDetails = useCallback(async () => {
    if (!selectedId) {
      return;
    }
    try {
      const result = await fetchSpecialistDetails(selectedId);
      setWorkingHours(result.hours);
      setTimeOffBlocks(result.blocks);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('detailsError'));
    }
  }, [fetchSpecialistDetails, selectedId, t]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const result = await fetchBase();
        if (!active) return;
        setSpecialists(result.specsData);
        setServices(result.activeServices);
        setTemplates(result.templatesData);
        setSelectedId((prev) => prev || result.specsData[0]?.id || '');
        setSelectedTemplateToApply((prev) => prev || result.templatesData[0]?.id || '');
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
  }, [fetchBase, t]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const result = await fetchSpecialistDetails(selectedId);
        if (!active) return;
        setWorkingHours(result.hours);
        setTimeOffBlocks(result.blocks);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t('detailsError'));
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [fetchSpecialistDetails, selectedId, t]);

  useEffect(() => {
    if (!canManageSpecialists || loading) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const shouldOpenNew = params.get('new') === '1';
    const shouldOpenHours = params.get('tab') === 'hours';
    if (!shouldOpenNew && !shouldOpenHours) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      if (shouldOpenNew) {
        createDialogRef.current?.showModal();
      }
      if (shouldOpenHours) {
        setActiveTab('hours');
      }
    });
    params.delete('new');
    params.delete('tab');
    const nextSearch = params.toString();
    window.history.replaceState(
      null,
      '',
      nextSearch ? `${window.location.pathname}?${nextSearch}` : window.location.pathname,
    );
    return () => window.cancelAnimationFrame(rafId);
  }, [canManageSpecialists, loading]);

  useEffect(() => {
    if (canManageSpecialists || selectedTplId !== 'new' || templates.length === 0) {
      return;
    }
    const first = templates[0];
    if (!first) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      setSelectedTplId(first.id);
      setTplName(first.name);
      setTplDescription(first.description ?? '');
      setTplBlocks(first.blocks.map((b) => ({ ...b })));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [canManageSpecialists, selectedTplId, templates]);

  const selectedSpecialist = useMemo(
    () => specialists.find((item) => item.id === selectedId) ?? null,
    [selectedId, specialists],
  );

  useEffect(() => {
    if (!selectedSpecialist) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      setEditName(selectedSpecialist.name);
      setEditTitle(selectedSpecialist.title ?? '');
      setEditColor(selectedSpecialist.colorHex);
      setEditActive(selectedSpecialist.isActive);
      setAccountEmail(selectedSpecialist.user?.email ?? '');
      setAccountPassword('');
      setAccountActive(selectedSpecialist.user?.isActive ?? true);

      const nextDrafts: Record<string, CustomOverrideDraft> = {};
      for (const link of selectedSpecialist.specialistServices) {
        nextDrafts[link.serviceId] = {
          duration:
            link.customDurationMinutes !== null ? String(link.customDurationMinutes) : '',
          buffer: link.customBufferMinutes !== null ? String(link.customBufferMinutes) : '',
          priceDollars:
            link.customPriceCents !== null ? String(link.customPriceCents / 100) : '',
        };
      }
      setOverrideDrafts(nextDrafts);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedSpecialist]);

  const filteredSpecialists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return specialists;
    }
    return specialists.filter(
      (spec) =>
        spec.name.toLowerCase().includes(q) ||
        (spec.title?.toLowerCase().includes(q) ?? false),
    );
  }, [searchQuery, specialists]);

  const stats = useMemo(() => {
    const activeCount = specialists.filter((s) => s.isActive).length;
    const assignedServiceIds = new Set(
      specialists.flatMap((s) => s.specialistServices.map((link) => link.serviceId)),
    );
    return {
      total: specialists.length,
      activeCount,
      coveredServices: assignedServiceIds.size,
    };
  }, [specialists]);

  const handleCreateSpecialist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const created = await request<StaffSpecialist>('/specialists', {
        method: 'POST',
        body: JSON.stringify({
          name: newSpecName,
          title: newSpecTitle.trim() ? newSpecTitle.trim() : undefined,
          colorHex: newSpecColor,
          ...(newSpecTemplateId ? { scheduleTemplateId: newSpecTemplateId } : {}),
          ...(newSpecServiceIds.length > 0 ? { serviceIds: newSpecServiceIds } : {}),
          ...(canManageAccounts && newSpecCreateAccount
            ? {
                account: {
                  email: newSpecEmail,
                  password: newSpecPassword,
                },
              }
            : {}),
        }),
      });
      setNewSpecName('');
      setNewSpecTitle('');
      setNewSpecTemplateId('');
      setNewSpecServiceIds([]);
      setNewSpecCreateAccount(!isDemoTenant);
      setNewSpecEmail('');
      setNewSpecPassword('');
      setSelectedId(created.id);
      createDialogRef.current?.close();
      setFeedback(
        canManageAccounts && newSpecCreateAccount
          ? t('createdWithAccountNotice')
          : t('createdNotice'),
      );
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('createError'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSpecialistAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSpecialist || !canManageAccounts) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/specialists/${selectedSpecialist.id}/account`, {
        method: 'PUT',
        body: JSON.stringify({
          ...(accountEmail.trim() ? { email: accountEmail.trim() } : {}),
          ...(accountPassword.trim() ? { password: accountPassword.trim() } : {}),
          ...(selectedSpecialist.user ? { isActive: accountActive } : {}),
        }),
      });
      setAccountPassword('');
      setFeedback(
        selectedSpecialist.user ? t('accountUpdatedNotice') : t('accountCreatedNotice'),
      );
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('accountError'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSpecialist || !canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/specialists/${selectedSpecialist.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editName,
          title: editTitle.trim() ? editTitle.trim() : null,
          colorHex: editColor,
          isActive: editActive,
        }),
      });
      setFeedback(t('profileUpdatedNotice'));
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('profileError'));
    } finally {
      setSaving(false);
    }
  };

  const toggleServiceAssignment = async (serviceId: string, assigned: boolean) => {
    if (!selectedSpecialist || !canManageSpecialists) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      if (assigned) {
        await request(`/specialists/${selectedSpecialist.id}/services/${serviceId}`, {
          method: 'DELETE',
        });
      } else {
        await request(`/specialists/${selectedSpecialist.id}/services`, {
          method: 'PUT',
          body: JSON.stringify({ serviceId }),
        });
      }
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('servicesError'));
    }
  };

  const saveServiceOverrides = async (serviceId: string) => {
    if (!selectedSpecialist || !canManageSpecialists) {
      return;
    }
    const draft = overrideDrafts[serviceId];
    if (!draft) {
      return;
    }

    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const customDurationMinutes = draft.duration.trim() ? Number(draft.duration) : null;
      const customBufferMinutes = draft.buffer.trim() ? Number(draft.buffer) : null;
      const customPriceCents = draft.priceDollars.trim()
        ? Math.max(0, Math.round(Number(draft.priceDollars) * 100))
        : null;

      await request(`/specialists/${selectedSpecialist.id}/services`, {
        method: 'PUT',
        body: JSON.stringify({
          serviceId,
          customDurationMinutes,
          customBufferMinutes,
          customPriceCents,
        }),
      });
      setFeedback(t('overrideSavedNotice'));
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('overrideError'));
    } finally {
      setSaving(false);
    }
  };

  const applyStandardSchedule = () => {
    if (!canManageSpecialists) {
      return;
    }
    setWorkingHours(buildStandardBlocks());
    setFeedback(t('standardLoadedNotice'));
  };

  const copyMondayToWeekdays = () => {
    if (!canManageSpecialists) {
      return;
    }
    setWorkingHours((prev) => copyMondayIntoWeekdays(prev));
    setFeedback(t('mondayCopiedNotice'));
  };

  const handleApplySavedTemplateToSpecialist = async () => {
    if (!selectedSpecialist || !selectedTemplateToApply || !canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/specialists/${selectedSpecialist.id}/apply-schedule-template`, {
        method: 'POST',
        body: JSON.stringify({ templateId: selectedTemplateToApply }),
      });
      setFeedback(t('templateAppliedNotice'));
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('applyTemplateError'));
    } finally {
      setSaving(false);
    }
  };

  const selectTemplateForEdit = (tpl: ScheduleTemplateItem | 'new') => {
    setError(null);
    setFeedback(null);
    if (tpl === 'new') {
      setSelectedTplId('new');
      setTplName('');
      setTplDescription('');
      setTplBlocks(buildStandardBlocks());
      return;
    }
    setSelectedTplId(tpl.id);
    setTplName(tpl.name);
    setTplDescription(tpl.description ?? '');
    setTplBlocks(tpl.blocks.map((b) => ({ ...b })));
  };

  const handleSaveTemplate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      if (selectedTplId === 'new') {
        const created = await request<ScheduleTemplateItem>('/schedule-templates', {
          method: 'POST',
          body: JSON.stringify({
            name: tplName,
            description: tplDescription.trim() ? tplDescription.trim() : undefined,
            blocks: tplBlocks,
          }),
        });
        setSelectedTplId(created.id);
        setFeedback(t('templateCreatedNotice'));
      } else {
        await request(`/schedule-templates/${selectedTplId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: tplName,
            description: tplDescription.trim() ? tplDescription.trim() : null,
            blocks: tplBlocks,
          }),
        });
        setFeedback(t('templateUpdatedNotice'));
      }
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('saveTemplateError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/schedule-templates/${id}`, { method: 'DELETE' });
      selectTemplateForEdit('new');
      setFeedback(t('templateDeletedNotice'));
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('deleteTemplateError'));
    } finally {
      setSaving(false);
    }
  };

  const addWorkingBlock = (dayOfWeek: number) => {
    setWorkingHours((prev) => [
      ...prev,
      { dayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' },
    ]);
  };

  const updateWorkingBlock = (
    index: number,
    field: 'startLocalTime' | 'endLocalTime',
    value: string,
  ) => {
    setWorkingHours((prev) =>
      prev.map((block, idx) => (idx === index ? { ...block, [field]: value } : block)),
    );
  };

  const removeWorkingBlock = (index: number) => {
    setWorkingHours((prev) => prev.filter((_, idx) => idx !== index));
  };

  const saveWorkingHours = async () => {
    if (!selectedSpecialist || !canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/specialists/${selectedSpecialist.id}/working-hours`, {
        method: 'PUT',
        body: JSON.stringify({ blocks: workingHours }),
      });
      setFeedback(t('hoursSavedNotice'));
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('saveHoursError'));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTimeOff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSpecialist || !timeOffStart || !timeOffEnd || !canManageSpecialists) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request('/time-off-blocks', {
        method: 'POST',
        body: JSON.stringify({
          specialistId: timeOffGlobal ? null : selectedSpecialist.id,
          startsAt: new Date(timeOffStart).toISOString(),
          endsAt: new Date(timeOffEnd).toISOString(),
          reason: timeOffReason.trim() ? timeOffReason.trim() : undefined,
        }),
      });
      setTimeOffStart('');
      setTimeOffEnd('');
      setTimeOffReason('');
      setFeedback(t('timeOffCreatedNotice'));
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('timeOffCreateError'));
    } finally {
      setSaving(false);
    }
  };

  const deleteTimeOff = async (id: string) => {
    if (!canManageSpecialists) {
      return;
    }
    try {
      await request(`/time-off-blocks/${id}`, { method: 'DELETE' });
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('timeOffDeleteError'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">{t('kicker')}</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">{t('subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] p-1">
            <button
              type="button"
              onClick={() => setSection('specialists')}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs ${
                section === 'specialists'
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                  : 'text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {t('sectionSpecialists', { count: specialists.length })}
            </button>
            <button
              type="button"
              onClick={() => setSection('templates')}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs ${
                section === 'templates'
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                  : 'text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {t('sectionTemplates', { count: templates.length })}
            </button>
          </div>

          {canManageSpecialists && section === 'specialists' ? (
            <button
              type="button"
              onClick={() => createDialogRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>{t('newSpecialist')}</span>
            </button>
          ) : null}
        </div>
      </div>

      {!canManageSpecialists ? <ReadOnlyRoleBanner message={t('readOnlyBanner')} /> : null}

      <div className="grid gap-4 sm:grid-cols-3">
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
            {stats.activeCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('statCovered')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.coveredServices}/{services.length}
          </p>
        </div>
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

      {section === 'templates' ? (
        !canManageSpecialists && templates.length === 0 ? (
          <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-10 text-center text-sm text-[var(--cf-ink-2)]">
            {t('emptyTemplatesReadOnly')}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
            <div className="cf-card h-fit space-y-3 rounded-[20px] border border-[var(--cf-border)] p-4">
              {canManageSpecialists ? (
                <button
                  type="button"
                  onClick={() => selectTemplateForEdit('new')}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    selectedTplId === 'new'
                      ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]'
                      : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink)]'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t('newTemplate')}</span>
                </button>
              ) : null}

              <div className="space-y-1.5">
                {templates.length === 0 ? (
                  <p className="p-2 text-xs text-[var(--cf-ink-3)]">{t('emptyTemplates')}</p>
                ) : (
                  templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => selectTemplateForEdit(tpl)}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                        selectedTplId === tpl.id
                          ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                          : 'text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]'
                      }`}
                    >
                      <p className="truncate text-sm font-semibold">{tpl.name}</p>
                      <p className="truncate font-mono text-[10px] opacity-75">
                        {t('templateBlocksCount', { count: tpl.blocks.length })}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={handleSaveTemplate}
              className="cf-plate space-y-5 rounded-[22px] border border-[var(--cf-border)] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border)] pb-4">
                <div>
                  <span className="cf-kicker">{t('templateKicker')}</span>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[var(--cf-ink)]">
                    {selectedTplId === 'new'
                      ? t('createTemplateTitle')
                      : canManageSpecialists
                        ? t('editTemplateTitle', { name: tplName })
                        : tplName}
                  </h2>
                </div>

                {selectedTplId !== 'new' && canManageSpecialists ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteTemplate(selectedTplId)}
                    className="rounded-full border border-[var(--cf-danger)]/40 bg-[var(--cf-danger-soft)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-danger)]"
                  >
                    {t('deleteTemplate')}
                  </button>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                    {t('templateNameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    disabled={!canManageSpecialists}
                    value={tplName}
                    onChange={(event) => setTplName(event.target.value)}
                    placeholder={t('templateNamePlaceholder')}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                    {t('templateDescLabel')}
                  </label>
                  <input
                    type="text"
                    disabled={!canManageSpecialists}
                    value={tplDescription}
                    onChange={(event) => setTplDescription(event.target.value)}
                    placeholder={t('templateDescPlaceholder')}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {canManageSpecialists ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTplBlocks(buildStandardBlocks())}
                      className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-ink)]"
                    >
                      {t('standardWeek')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTplBlocks((prev) => copyMondayIntoWeekdays(prev))}
                      className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-ink)]"
                    >
                      {t('copyMonday')}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
                  >
                    {saving ? t('saving') : t('saveTemplate')}
                  </button>
                </div>
              ) : null}

              <div className="space-y-2.5">
                {WEEK_DAY_KEYS.map((day) => {
                  const dayEntries = tplBlocks
                    .map((block, index) => ({ block, index }))
                    .filter((item) => item.block.dayOfWeek === day.dayOfWeek);

                  return (
                    <div
                      key={day.dayOfWeek}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/50 p-3.5"
                    >
                      <span className="w-24 pt-1 text-sm font-semibold text-[var(--cf-ink)]">
                        {tDays(day.key)}
                      </span>

                      <div className="flex flex-1 flex-wrap items-center gap-2.5">
                        {dayEntries.length === 0 ? (
                          <span className="font-mono text-xs text-[var(--cf-ink-3)]">
                            {t('dayOff')}
                          </span>
                        ) : (
                          dayEntries.map(({ block, index }) =>
                            canManageSpecialists ? (
                              <div
                                key={index}
                                className="flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-2.5 py-1.5"
                              >
                                <CfTimePicker
                                  variant="compact"
                                  ariaLabel={t('tplStartAria')}
                                  value={block.startLocalTime}
                                  stepMinutes={15}
                                  onChange={(nextTime) =>
                                    setTplBlocks((prev) =>
                                      prev.map((item, idx) =>
                                        idx === index
                                          ? { ...item, startLocalTime: nextTime }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                                <span className="text-xs text-[var(--cf-ink-3)]">–</span>
                                <CfTimePicker
                                  variant="compact"
                                  ariaLabel={t('tplEndAria')}
                                  value={block.endLocalTime}
                                  stepMinutes={15}
                                  onChange={(nextTime) =>
                                    setTplBlocks((prev) =>
                                      prev.map((item, idx) =>
                                        idx === index
                                          ? { ...item, endLocalTime: nextTime }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                                <button
                                  type="button"
                                  aria-label={t('tplDeleteBlockAria')}
                                  onClick={() =>
                                    setTplBlocks((prev) => prev.filter((_, idx) => idx !== index))
                                  }
                                  className="ml-1 text-[var(--cf-ink-3)] hover:text-[var(--cf-danger)]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span
                                key={index}
                                className="inline-flex items-center rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1.5 font-mono text-xs text-[var(--cf-ink)] tabular-nums"
                              >
                                {block.startLocalTime} – {block.endLocalTime}
                              </span>
                            ),
                          )
                        )}
                      </div>

                      {canManageSpecialists ? (
                        <button
                          type="button"
                          onClick={() =>
                            setTplBlocks((prev) => [
                              ...prev,
                              {
                                dayOfWeek: day.dayOfWeek,
                                startLocalTime: '09:00',
                                endLocalTime: '13:00',
                              },
                            ])
                          }
                          className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--cf-ink)]"
                        >
                          {t('addBlock')}
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </form>
          </div>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
          <div className="cf-card h-fit rounded-[20px] border border-[var(--cf-border)] p-4">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] py-1.5 pr-3 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
              />
            </div>

            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }, (_, idx) => (
                  <SkeletonBox key={idx} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredSpecialists.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(spec.id);
                      setFeedback(null);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                      spec.id === selectedId
                        ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                        : 'text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: spec.colorHex }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{spec.name}</span>
                        <span className="block truncate font-mono text-[10px] opacity-70">
                          {t('specMeta', {
                            count: spec.specialistServices.length,
                            status: spec.isActive ? t('active') : t('inactive'),
                          })}
                        </span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedSpecialist ? (
            <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cf-border)] pb-5">
                <div className="flex items-center gap-3">
                  <span
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: selectedSpecialist.colorHex }}
                  />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[var(--cf-ink)]">
                      {selectedSpecialist.name}
                    </h2>
                    <p className="font-mono text-xs text-[var(--cf-ink-3)]">
                      {selectedSpecialist.title ?? t('noTitle')} ·{' '}
                      {selectedSpecialist.isActive ? t('activeOnBooking') : t('paused')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5" role="tablist">
                  {(
                    [
                      { id: 'profile', label: t('tabProfile') },
                      { id: 'services', label: t('tabServices') },
                      { id: 'hours', label: t('tabHours') },
                      { id: 'timeoff', label: t('tabTimeOff') },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-full px-3.5 py-1.5 font-mono text-xs ${
                        activeTab === tab.id
                          ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                          : 'border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'profile' ? (
                <div className="mt-6 max-w-xl space-y-8">
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="edit-spec-name"
                          className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                        >
                          {t('fullNameLabel')}
                        </label>
                        <input
                          id="edit-spec-name"
                          type="text"
                          required
                          minLength={2}
                          disabled={!canManageSpecialists}
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="edit-spec-title"
                          className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                        >
                          {t('titleLabel')}
                        </label>
                        <input
                          id="edit-spec-title"
                          type="text"
                          disabled={!canManageSpecialists}
                          value={editTitle}
                          onChange={(event) => setEditTitle(event.target.value)}
                          placeholder={t('titlePlaceholder')}
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]">
                        {t('colorLabel')}
                      </span>
                      <div className="mt-2 flex flex-wrap items-center gap-2.5">
                        {COLOR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            disabled={!canManageSpecialists}
                            aria-label={t('colorAria', { hex })}
                            onClick={() => setEditColor(hex)}
                            style={{ backgroundColor: hex }}
                            className={`h-7 w-7 rounded-full border-2 transition disabled:cursor-not-allowed disabled:opacity-60 ${
                              editColor.toUpperCase() === hex.toUpperCase()
                                ? 'scale-110 border-[var(--cf-ink)]'
                                : 'border-transparent'
                            }`}
                          />
                        ))}
                        <input
                          type="color"
                          disabled={!canManageSpecialists}
                          aria-label={t('customColorAria')}
                          value={editColor}
                          onChange={(event) => setEditColor(event.target.value)}
                          className="h-8 w-11 cursor-pointer rounded-lg border border-[var(--cf-border-strong)] bg-transparent disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <label
                      className={`flex items-center gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 px-4 py-3 text-sm ${
                        canManageSpecialists ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!canManageSpecialists}
                        checked={editActive}
                        onChange={(event) => setEditActive(event.target.checked)}
                      />
                      <span>{t('isActiveLabel')}</span>
                    </label>

                    {canManageSpecialists ? (
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-full bg-[var(--cf-accent)] px-6 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                      >
                        {saving ? t('saving') : t('saveProfile')}
                      </button>
                    ) : null}
                  </form>

                  {canManageAccounts ? (
                    <form
                      onSubmit={handleSaveSpecialistAccount}
                      className="space-y-4 border-t border-dashed border-[var(--cf-border-strong)] pt-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="cf-kicker">{t('accountKicker')}</span>
                          <h3 className="mt-1 font-display text-base font-semibold text-[var(--cf-ink)]">
                            {selectedSpecialist.user
                              ? t('accountTitleEdit')
                              : t('accountTitleCreate')}
                          </h3>
                        </div>
                        {selectedSpecialist.user ? (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                              selectedSpecialist.user.isActive
                                ? 'border-[var(--cf-emerald)]/30 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                                : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-3)]'
                            }`}
                          >
                            {selectedSpecialist.user.isActive
                              ? t('accountActive')
                              : t('accountSuspended')}
                          </span>
                        ) : null}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                            {t('accountEmailLabel')}
                          </label>
                          <input
                            type="email"
                            required={!selectedSpecialist.user}
                            value={accountEmail}
                            onChange={(event) => setAccountEmail(event.target.value)}
                            placeholder={t('accountEmailPlaceholder')}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                            {selectedSpecialist.user
                              ? t('accountPasswordOptional')
                              : t('accountPasswordRequired')}
                          </label>
                          <CfPasswordInput
                            required={!selectedSpecialist.user}
                            minLength={8}
                            value={accountPassword}
                            onChange={(event) => setAccountPassword(event.target.value)}
                            placeholder="••••••••"
                            className="w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] py-2 pl-3 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
                          />
                        </div>
                      </div>

                      {selectedSpecialist.user ? (
                        <label className="flex items-center gap-2 text-xs text-[var(--cf-ink-2)]">
                          <input
                            type="checkbox"
                            checked={accountActive}
                            onChange={(event) => setAccountActive(event.target.checked)}
                          />
                          {t('accountActiveCheck')}
                        </label>
                      ) : null}

                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-5 py-2 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)] disabled:opacity-60"
                      >
                        {saving
                          ? t('saving')
                          : selectedSpecialist.user
                            ? t('updateAccount')
                            : t('createAccount')}
                      </button>
                    </form>
                  ) : canManageSpecialists && isDemoTenant ? (
                    <div className="border-t border-dashed border-[var(--cf-border-strong)] pt-6">
                      <ReadOnlyRoleBanner
                        message={t('demoAccountBanner', {
                          tenantName: tenant?.name ?? 'CupoFlow Demo',
                        })}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {activeTab === 'services' ? (
                <div className="mt-6 space-y-3">
                  {services.map((service) => {
                    const link = selectedSpecialist.specialistServices.find(
                      (item) => item.serviceId === service.id,
                    );
                    const assigned = Boolean(link);
                    const draft = overrideDrafts[service.id] ?? {
                      duration: '',
                      buffer: '',
                      priceDollars: '',
                    };
                    const hasCustomOverride = Boolean(
                      draft.duration || draft.buffer || draft.priceDollars,
                    );

                    return (
                      <div
                        key={service.id}
                        className={`rounded-2xl border p-4 transition ${
                          assigned
                            ? 'border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)]/35'
                            : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          {canManageSpecialists ? (
                            <label className="flex cursor-pointer items-center gap-3">
                              <input
                                type="checkbox"
                                checked={assigned}
                                onChange={() => toggleServiceAssignment(service.id, assigned)}
                              />
                              <div>
                                <p className="text-sm font-semibold text-[var(--cf-ink)]">
                                  {service.name}
                                </p>
                                <p className="font-mono text-[11px] text-[var(--cf-ink-3)] tabular-nums">
                                  {t('serviceBase', {
                                    duration: service.durationMinutes,
                                    buffer: service.bufferMinutes,
                                    price: formatCurrency(
                                      service.priceCents,
                                      service.currency,
                                      locale,
                                    ),
                                  })}
                                </p>
                              </div>
                            </label>
                          ) : (
                            <div className="flex w-full flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-[var(--cf-ink)]">
                                  {service.name}
                                </p>
                                <p className="font-mono text-[11px] text-[var(--cf-ink-3)] tabular-nums">
                                  {t('serviceBase', {
                                    duration: service.durationMinutes,
                                    buffer: service.bufferMinutes,
                                    price: formatCurrency(
                                      service.priceCents,
                                      service.currency,
                                      locale,
                                    ),
                                  })}
                                </p>
                              </div>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                                  assigned
                                    ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                                    : 'border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-3)]'
                                }`}
                              >
                                {assigned ? t('assigned') : t('unassigned')}
                              </span>
                            </div>
                          )}
                        </div>

                        {assigned && (canManageSpecialists || hasCustomOverride) ? (
                          <div
                            className={`mt-3 grid gap-3 border-t border-dashed border-[var(--cf-border-strong)] pt-3 sm:items-end ${
                              canManageSpecialists ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                            }`}
                          >
                            <div>
                              <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                                {t('customDurationLabel')}
                              </label>
                              <input
                                type="number"
                                min={5}
                                max={480}
                                disabled={!canManageSpecialists}
                                value={draft.duration}
                                onChange={(event) =>
                                  setOverrideDrafts((prev) => ({
                                    ...prev,
                                    [service.id]: { ...draft, duration: event.target.value },
                                  }))
                                }
                                placeholder={String(service.durationMinutes)}
                                className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                                {t('customBufferLabel')}
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={120}
                                disabled={!canManageSpecialists}
                                value={draft.buffer}
                                onChange={(event) =>
                                  setOverrideDrafts((prev) => ({
                                    ...prev,
                                    [service.id]: { ...draft, buffer: event.target.value },
                                  }))
                                }
                                placeholder={String(service.bufferMinutes)}
                                className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                                {t('customPriceLabel', { currency })}
                              </label>
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                disabled={!canManageSpecialists}
                                value={draft.priceDollars}
                                onChange={(event) =>
                                  setOverrideDrafts((prev) => ({
                                    ...prev,
                                    [service.id]: { ...draft, priceDollars: event.target.value },
                                  }))
                                }
                                placeholder={String(service.priceCents / 100)}
                                className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                              />
                            </div>
                            {canManageSpecialists ? (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void saveServiceOverrides(service.id)}
                                className="h-9.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-4 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)] disabled:opacity-60"
                              >
                                {t('applyOverride')}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {activeTab === 'hours' ? (
                <div className="mt-6 space-y-4">
                  {templates.length > 0 && canManageSpecialists ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 p-3.5">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                          {t('applyTemplateLabel')}
                        </span>
                        <CfSelect
                          variant="pill"
                          ariaLabel={t('selectTemplateAria')}
                          value={selectedTemplateToApply}
                          onChange={setSelectedTemplateToApply}
                          options={templates.map((tpl) => ({
                            value: tpl.id,
                            label: tpl.name,
                            badge: t('blocksBadge', { count: tpl.blocks.length }),
                          }))}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={saving || !selectedTemplateToApply}
                        onClick={() => void handleApplySavedTemplateToSpecialist()}
                        className="rounded-full border border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)] px-4 py-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] hover:brightness-95 disabled:opacity-60"
                      >
                        {t('applyNow')}
                      </button>
                    </div>
                  ) : null}

                  {canManageSpecialists ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={applyStandardSchedule}
                          className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-ink)] hover:bg-[var(--cf-surface)]"
                        >
                          {t('standardWeek')}
                        </button>
                        <button
                          type="button"
                          onClick={copyMondayToWeekdays}
                          className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-ink)] hover:bg-[var(--cf-surface)]"
                        >
                          {t('copyMonday')}
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={saveWorkingHours}
                        className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                      >
                        {saving ? t('saving') : t('saveHours')}
                      </button>
                    </div>
                  ) : null}

                  <div className="space-y-2.5">
                    {WEEK_DAY_KEYS.map((day) => {
                      const dayEntries = workingHours
                        .map((block, index) => ({ block, index }))
                        .filter((item) => item.block.dayOfWeek === day.dayOfWeek);

                      return (
                        <div
                          key={day.dayOfWeek}
                          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/50 p-3.5"
                        >
                          <span className="w-24 pt-1 text-sm font-semibold text-[var(--cf-ink)]">
                            {tDays(day.key)}
                          </span>

                          <div className="flex flex-1 flex-wrap items-center gap-2.5">
                            {dayEntries.length === 0 ? (
                              <span className="font-mono text-xs text-[var(--cf-ink-3)]">
                                {t('dayOff')}
                              </span>
                            ) : (
                              dayEntries.map(({ block, index }) =>
                                canManageSpecialists ? (
                                  <div
                                    key={index}
                                    className="flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-2.5 py-1.5"
                                  >
                                    <CfTimePicker
                                      variant="compact"
                                      ariaLabel={t('hourStartAria')}
                                      value={block.startLocalTime}
                                      stepMinutes={15}
                                      onChange={(nextTime) =>
                                        updateWorkingBlock(index, 'startLocalTime', nextTime)
                                      }
                                    />
                                    <span className="text-xs text-[var(--cf-ink-3)]">–</span>
                                    <CfTimePicker
                                      variant="compact"
                                      ariaLabel={t('hourEndAria')}
                                      value={block.endLocalTime}
                                      stepMinutes={15}
                                      onChange={(nextTime) =>
                                        updateWorkingBlock(index, 'endLocalTime', nextTime)
                                      }
                                    />
                                    <button
                                      type="button"
                                      aria-label={t('hourDeleteAria')}
                                      onClick={() => removeWorkingBlock(index)}
                                      className="ml-1 text-[var(--cf-ink-3)] hover:text-[var(--cf-danger)]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <span
                                    key={index}
                                    className="inline-flex items-center rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1.5 font-mono text-xs text-[var(--cf-ink)] tabular-nums"
                                  >
                                    {block.startLocalTime} – {block.endLocalTime}
                                  </span>
                                ),
                              )
                            )}
                          </div>

                          {canManageSpecialists ? (
                            <button
                              type="button"
                              onClick={() => addWorkingBlock(day.dayOfWeek)}
                              className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-border-strong)]"
                            >
                              {t('addBlock')}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {activeTab === 'timeoff' ? (
                <div className="mt-6 space-y-5">
                  {canManageSpecialists ? (
                    <form onSubmit={handleCreateTimeOff} className="space-y-3">
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="min-w-0">
                          <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                            {t('timeOffStartLabel')}
                          </label>
                          <CfDateTimePicker
                            ariaLabel={t('timeOffStartAria')}
                            value={timeOffStart}
                            onChange={setTimeOffStart}
                            stepMinutes={15}
                          />
                        </div>
                        <div className="min-w-0">
                          <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                            {t('timeOffEndLabel')}
                          </label>
                          <CfDateTimePicker
                            ariaLabel={t('timeOffEndAria')}
                            value={timeOffEnd}
                            onChange={setTimeOffEnd}
                            stepMinutes={15}
                          />
                        </div>
                      </div>
                      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                        <div className="min-w-0">
                          <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                            {t('timeOffReasonLabel')}
                          </label>
                          <input
                            type="text"
                            value={timeOffReason}
                            onChange={(event) => setTimeOffReason(event.target.value)}
                            placeholder={t('timeOffReasonPlaceholder')}
                            className={`${INPUT_CLASS} text-xs`}
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={saving}
                          className="h-9.5 shrink-0 rounded-full bg-[var(--cf-ink)] px-5 text-xs font-medium text-[var(--cf-surface)] hover:opacity-90 disabled:opacity-60"
                        >
                          {t('timeOffSubmit')}
                        </button>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[var(--cf-ink-2)]">
                        <input
                          type="checkbox"
                          checked={timeOffGlobal}
                          onChange={(event) => setTimeOffGlobal(event.target.checked)}
                        />
                        {t('timeOffGlobalCheck')}
                      </label>
                    </form>
                  ) : null}

                  <div className="space-y-2">
                    {timeOffBlocks.length === 0 ? (
                      <p className="text-xs text-[var(--cf-ink-3)]">{t('timeOffEmpty')}</p>
                    ) : (
                      timeOffBlocks.map((block) => (
                        <div
                          key={block.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 px-4 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-mono font-medium text-[var(--cf-ink)] tabular-nums">
                              {new Date(block.startsAt).toLocaleString(intlLocale)} –{' '}
                              {new Date(block.endsAt).toLocaleString(intlLocale)}
                            </span>
                            <span className="ml-2 text-[var(--cf-ink-2)]">
                              {block.specialistId === null ? t('timeOffGlobalBadge') : ''}
                              {block.reason ? ` · ${block.reason}` : ''}
                            </span>
                          </div>
                          {canManageSpecialists ? (
                            <button
                              type="button"
                              onClick={() => deleteTimeOff(block.id)}
                              className="font-mono text-[var(--cf-danger)] hover:underline"
                            >
                              {t('delete')}
                            </button>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      {canManageSpecialists ? (
        <dialog
          ref={createDialogRef}
          closedby="any"
          aria-labelledby="create-spec-title"
          className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
        >
          <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
            <h2
              id="create-spec-title"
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

          <form onSubmit={handleCreateSpecialist} className="mt-5 space-y-4">
            <div>
              <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                {t('fullNameLabel')}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={newSpecName}
                onChange={(event) => setNewSpecName(event.target.value)}
                placeholder={t('newNamePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                {t('newTitleLabel')}
              </label>
              <input
                type="text"
                value={newSpecTitle}
                onChange={(event) => setNewSpecTitle(event.target.value)}
                placeholder={t('newTitlePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
            {templates.length > 0 ? (
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                  {t('newTemplateLabel')}
                </label>
                <CfSelect
                  ariaLabel={t('newTemplateAria')}
                  value={newSpecTemplateId}
                  onChange={setNewSpecTemplateId}
                  options={[
                    { value: '', label: t('configureLater') },
                    ...templates.map((tpl) => ({
                      value: tpl.id,
                      label: tpl.name,
                      description: t('templateBlocksCount', { count: tpl.blocks.length }),
                    })),
                  ]}
                />
              </div>
            ) : null}
            {services.length > 0 ? (
              <div>
                <span className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                  {t('newServicesLabel')}
                </span>
                <div className="mt-2 max-h-32 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 p-3">
                  {services.map((srv) => {
                    const checked = newSpecServiceIds.includes(srv.id);
                    return (
                      <label key={srv.id} className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) => {
                            setNewSpecServiceIds((prev) =>
                              event.target.checked
                                ? [...prev, srv.id]
                                : prev.filter((id) => id !== srv.id),
                            );
                          }}
                        />
                        <span className="truncate text-[var(--cf-ink)]">{srv.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {canManageAccounts ? (
              <div className="space-y-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 p-3.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--cf-ink)]">
                  <input
                    type="checkbox"
                    checked={newSpecCreateAccount}
                    onChange={(event) => setNewSpecCreateAccount(event.target.checked)}
                  />
                  <span>{t('newCreateAccountCheck')}</span>
                </label>

                {newSpecCreateAccount ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                        {t('newEmailLabel')}
                      </label>
                      <input
                        type="email"
                        required={newSpecCreateAccount}
                        value={newSpecEmail}
                        onChange={(event) => setNewSpecEmail(event.target.value)}
                        placeholder={t('newEmailPlaceholder')}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                        {t('newPasswordLabel')}
                      </label>
                      <CfPasswordInput
                        required={newSpecCreateAccount}
                        minLength={8}
                        value={newSpecPassword}
                        onChange={(event) => setNewSpecPassword(event.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] py-2 pl-3 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="flex items-center justify-between">
              <label htmlFor="new-spec-color" className="text-xs text-[var(--cf-ink-2)]">
                {t('newColorLabel')}
              </label>
              <input
                id="new-spec-color"
                type="color"
                value={newSpecColor}
                onChange={(event) => setNewSpecColor(event.target.value)}
                className="h-8 w-12 cursor-pointer rounded-lg border border-[var(--cf-border-strong)] bg-transparent"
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
      ) : null}
    </div>
  );
}
