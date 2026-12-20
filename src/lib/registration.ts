import { CommodityCategory, PriceUnit, QualityGrade } from '../types/market';

export type MemberRole = 'farmer' | 'customer';

export interface PublicAccount {
  id: string;
  role: MemberRole;
  displayLabel: string;
  mobileMasked: string;
  locationText: string;
  locationType: 'rural' | 'not_required';
  verifiedReason: string;
  createdAt: string;
}

const SESSION_TOKEN_KEY = 'px_session_token_v1';

export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredSessionToken();
  const base: Record<string, string> = { ...(extra || {}) };
  if (token) {
    base.Authorization = `Bearer ${token}`;
  }
  return base;
}

export interface MemberProfile {
  uid: string;
  role: MemberRole;
  fullName: string;
  mobileNumber: string;
  mobileKey: string;
  locationText: string;
  locationType: 'rural' | 'not_required';
  verifiedReason: string;
  createdAtMs: number;
}

export interface VerifyLocationResponse {
  isRural: boolean;
  classification: 'rural' | 'semi_urban' | 'urban';
  normalizedLocation: string;
  reason: string;
}

export function normalizeMobile(raw: string): { valid: boolean; normalized: string; error?: string } {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (!cleaned) {
    return { valid: false, normalized: '', error: 'Mobile number is required.' };
  }

  let digits = cleaned;
  if (digits.startsWith('+91') && digits.length === 13) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('+')) {
    digits = digits.slice(1);
  }

  if (!/^\d+$/.test(digits)) {
    return { valid: false, normalized: '', error: 'Mobile number can contain digits only.' };
  }

  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return { valid: true, normalized: `+91${digits}` };
  }

  if (digits.length >= 10 && digits.length <= 15 && /^[1-9]\d{9,14}$/.test(digits)) {
    return { valid: true, normalized: `+${digits}` };
  }

  return {
    valid: false,
    normalized: '',
    error: 'Enter a valid 10-digit Indian mobile number (starting with 6–9) or international number with country code.',
  };
}

export async function hashMobileKey(normalizedMobile: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`pricexact_mobile_v1:${normalizedMobile}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(buffer));
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `m_${hex.slice(0, 40)}`;
}

export function maskMobile(normalized: string): string {
  if (normalized.length < 6) return normalized;
  return `${normalized.slice(0, 4)}••••${normalized.slice(-4)}`;
}

/**
 * Current calendar date key in India Standard Time (Asia/Kolkata, UTC+5:30).
 */
export function getISTDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

export function slugifyMarket(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}

/**
 * Deterministic daily submission lock ID ensuring 1 user can submit
 * only 1 price per (marketArea, commodityId) per IST calendar day.
 */
export function buildDailyLockKey(
  uid: string,
  dateKey: string,
  marketArea: string,
  commodityId: string,
): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  const compactDate = dateKey.replace(/-/g, '');
  const marketSlug = slugifyMarket(marketArea);
  const itemSlug = commodityId.replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  return `d_${safeUid}_${compactDate}_${marketSlug}_${itemSlug}`.slice(0, 128);
}

export interface PriceSubmissionPayload {
  commodityId: string;
  commodityName: string;
  category: CommodityCategory;
  marketArea: string;
  pricePerUnit: number;
  unit: PriceUnit;
  quantity: number;
  qualityGrade: QualityGrade;
  notes: string;
  editingId?: string;
}
