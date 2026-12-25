export const DEMO_TENANT_SLUGS = ['clinica-aura', 'aura-dental-clinic'] as const;
export const DEMO_TENANT_SLUG = 'clinica-aura';

export function isDemoTenantSlug(slug: string | undefined): boolean {
  if (!slug) {
    return false;
  }
  const normalized = slug.trim().toLowerCase();
  return (DEMO_TENANT_SLUGS as readonly string[]).includes(normalized);
}

const JUST_REGISTERED_KEY = 'cupoflow:onboarding:just-registered';
const TOUR_DONE_PREFIX = 'cupoflow:onboarding:tour-done:';
const CHECKLIST_DISMISSED_PREFIX = 'cupoflow:onboarding:checklist-dismissed:';
const LINK_SHARED_PREFIX = 'cupoflow:onboarding:link-shared:';

function readLocal(key: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeLocal(key: string, value: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (value) {
      window.localStorage.setItem(key, '1');
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function isOnboardingEligible(
  tenantSlug: string | undefined,
  canManageCatalog: boolean,
): boolean {
  return Boolean(tenantSlug && !isDemoTenantSlug(tenantSlug) && canManageCatalog);
}

export function markJustRegistered(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(JUST_REGISTERED_KEY, '1');
  } catch {
    // Ignore storage failures
  }
}

export function consumeJustRegistered(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const flag = window.sessionStorage.getItem(JUST_REGISTERED_KEY) === '1';
    if (flag) {
      window.sessionStorage.removeItem(JUST_REGISTERED_KEY);
    }
    return flag;
  } catch {
    return false;
  }
}

export function isTourCompleted(tenantId: string): boolean {
  return readLocal(`${TOUR_DONE_PREFIX}${tenantId}`);
}

export function markTourCompleted(tenantId: string): void {
  writeLocal(`${TOUR_DONE_PREFIX}${tenantId}`, true);
}

export function isChecklistDismissed(tenantId: string): boolean {
  return readLocal(`${CHECKLIST_DISMISSED_PREFIX}${tenantId}`);
}

export function markChecklistDismissed(tenantId: string): void {
  writeLocal(`${CHECKLIST_DISMISSED_PREFIX}${tenantId}`, true);
}

export function isBookingLinkShared(tenantId: string): boolean {
  return readLocal(`${LINK_SHARED_PREFIX}${tenantId}`);
}

export function markBookingLinkShared(tenantId: string): void {
  writeLocal(`${LINK_SHARED_PREFIX}${tenantId}`, true);
}
