import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface StoredAccount {
  id: string;
  role: 'farmer' | 'customer';
  mobileHash: string;
  mobileMasked: string;
  displayLabel: string;
  locationText: string;
  locationType: 'rural' | 'not_required';
  verifiedReason: string;
  createdAt: string;
}

export interface StoredReport {
  id: string;
  commodityId: string;
  commodityName: string;
  category: string;
  marketArea: string;
  role: 'farmer' | 'consumer';
  transactionType: 'sold' | 'bought';
  pricePerUnit: number;
  unit: string;
  quantity: number;
  qualityGrade: 'grade_a' | 'standard' | 'bulk';
  notes: string;
  authorId: string;
  authorDisplay: string;
  dateKey: string;
  dailyLockKey: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredPrediction {
  id: string;
  commodityId: string;
  commodityName: string;
  marketArea: string;
  horizonDays: number;
  direction: 'up' | 'down' | 'stable';
  currentPrice: number;
  predictedMin: number;
  predictedMax: number;
  expectedChangePct: number;
  confidence: 'low' | 'medium' | 'high';
  summary: string;
  keyFactors: string[];
  ownerId: string;
  createdAtMs: number;
}

interface StoreShape {
  sessionSecret: string;
  accounts: StoredAccount[];
  reports: StoredReport[];
  predictions: StoredPrediction[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'pricexact-store.json');

let memoryStore: StoreShape | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): StoreShape {
  if (memoryStore) return memoryStore;
  ensureDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      memoryStore = {
        sessionSecret:
          typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
            ? parsed.sessionSecret
            : crypto.randomBytes(32).toString('hex'),
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        predictions: Array.isArray(parsed.predictions) ? parsed.predictions : [],
      };
      return memoryStore;
    } catch (err) {
      console.error('Could not parse pricexact-store.json, resetting:', err);
    }
  }

  memoryStore = {
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    accounts: [],
    reports: [],
    predictions: [],
  };
  saveStore();
  return memoryStore;
}

export function saveStore(): void {
  if (!memoryStore) return;
  ensureDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(memoryStore, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function normalizeServerMobile(raw: unknown): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  if (typeof raw !== 'string') {
    return { valid: false, normalized: '', error: 'Mobile number is required.' };
  }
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
    error: 'Enter a valid 10-digit mobile number (e.g. 9876543210).',
  };
}

export function hashMobile(normalizedMobile: string): string {
  return crypto
    .createHash('sha256')
    .update(`pricexact_mobile_v2:${normalizedMobile}`)
    .digest('hex');
}

export function maskMobileNumber(normalized: string): string {
  if (normalized.length < 6) return normalized;
  return `${normalized.slice(0, 4)}••••${normalized.slice(-4)}`;
}

export function getISTDateKeyServer(date = new Date()): string {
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

export function createDailyLockKey(
  accountId: string,
  dateKey: string,
  marketArea: string,
  commodityId: string,
): string {
  const marketSlug = marketArea
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const itemSlug = commodityId.replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  return `d_${accountId}_${dateKey.replace(/-/g, '')}_${marketSlug}_${itemSlug}`;
}

export function signSessionToken(accountId: string): string {
  const store = loadStore();
  const payload = Buffer.from(JSON.stringify({ uid: accountId, iat: Date.now() })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', store.sessionSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): StoredAccount | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const store = loadStore();
  const expected = crypto
    .createHmac('sha256', store.sessionSecret)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
    };
    if (!decoded.uid) return null;
    return store.accounts.find((a) => a.id === decoded.uid) || null;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export function toPublicAccount(account: StoredAccount) {
  return {
    id: account.id,
    role: account.role,
    displayLabel: account.displayLabel,
    mobileMasked: account.mobileMasked,
    locationText: account.locationText,
    locationType: account.locationType,
    verifiedReason: account.verifiedReason,
    createdAt: account.createdAt,
  };
}
