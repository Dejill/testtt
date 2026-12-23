import { defaultProfile } from '../data/mockData';
import type { AppData, UserProfile } from '../types';

export const STORAGE_KEY = 'ladespar-state-v1';

const numericFields = ['batteryKwh', 'consumptionKwhPer100Km', 'kmPerWeek', 'fixedPriceDkkPerKwh', 'distanceToPanelM', 'solarKwp', 'chargingCurrentA'] as const;

export function createProfileId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `profil-${Date.now()}`;
}

export function createEmptyProfile(): UserProfile {
  return { ...defaultProfile, id: createProfileId(), name: 'Ny elbil' };
}

export function getDefaultAppData(): AppData {
  return {
    profiles: [{ ...defaultProfile }],
    activeProfileId: defaultProfile.id,
    compareProfileIds: [defaultProfile.id],
    theme: 'dark',
  };
}

function normalizeProfile(value: unknown): UserProfile | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<UserProfile>;
  if (typeof candidate.id !== 'string' || !candidate.id || typeof candidate.name !== 'string' || !candidate.name.trim()) return null;
  const profile: UserProfile = { ...defaultProfile, ...candidate, id: candidate.id, name: candidate.name };
  if (numericFields.some((key) => typeof profile[key] !== 'number' || !Number.isFinite(profile[key] as number))) return null;
  if (!['night', 'flex', 'any'].includes(profile.chargingWindow)) return null;
  if (!['fixed', 'dynamic'].includes(profile.tariffType)) return null;
  if (!['DK1', 'DK2'].includes(profile.priceArea)) return null;
  if (!['villa', 'rækkehus', 'lejlighed'].includes(profile.homeType)) return null;
  if (!['1x16', '3x16', '3x32'].includes(profile.fuse)) return null;
  if (typeof profile.carModel !== 'string' || typeof profile.customModel !== 'string') return null;
  if (typeof profile.solar !== 'boolean' || typeof profile.heatPump !== 'boolean') return null;
  if (typeof profile.electricKettle !== 'boolean' || typeof profile.stove !== 'boolean') return null;
  return profile;
}

function normalizeData(value: unknown): AppData | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Partial<AppData>;
  if (!Array.isArray(data.profiles) || data.profiles.length === 0) return null;
  const profiles = data.profiles.map(normalizeProfile);
  if (profiles.some((profile) => profile === null)) return null;
  const validProfiles = profiles as UserProfile[];
  const activeProfileId = validProfiles.some((profile) => profile.id === data.activeProfileId)
    ? data.activeProfileId as string
    : validProfiles[0].id;
  const compareProfileIds = Array.isArray(data.compareProfileIds)
    ? data.compareProfileIds.filter((id): id is string => typeof id === 'string' && validProfiles.some((profile) => profile.id === id))
    : [activeProfileId];
  return {
    profiles: validProfiles,
    activeProfileId,
    compareProfileIds: compareProfileIds.length ? compareProfileIds : [activeProfileId],
    theme: data.theme === 'light' ? 'light' : 'dark',
  };
}

export function loadAppData(): { data: AppData; hasSavedData: boolean } {
  if (typeof window !== 'undefined') {
    const shared = new URLSearchParams(window.location.search).get('data');
    if (shared) {
      try {
        const parsed = normalizeData(JSON.parse(shared));
        if (parsed) return { data: parsed, hasSavedData: true };
      } catch {
      }
    }
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = normalizeData(JSON.parse(saved));
        if (parsed) return { data: parsed, hasSavedData: true };
      }
    } catch {
    }
  }
  return { data: getDefaultAppData(), hasSavedData: false };
}

export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
  }
}

export function createShareUrl(data: AppData): string {
  const activeProfile = data.profiles.find((profile) => profile.id === data.activeProfileId) ?? data.profiles[0];
  const shareData: AppData = {
    ...data,
    profiles: [activeProfile],
    activeProfileId: activeProfile.id,
    compareProfileIds: [activeProfile.id],
  };
  const url = new URL(window.location.href);
  url.searchParams.set('data', JSON.stringify(shareData));
  url.hash = '';
  return url.toString();
}
