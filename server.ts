import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import {
  createDailyLockKey,
  getISTDateKeyServer,
  hashMobile,
  loadStore,
  maskMobileNumber,
  normalizeServerMobile,
  parseCookieHeader,
  saveStore,
  signSessionToken,
  StoredAccount,
  StoredPrediction,
  StoredReport,
  toPublicAccount,
  verifySessionToken,
} from './server/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_COOKIE_NAME = 'px_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30;

function createGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clipString(value: unknown, limit: number): string {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

function boundNumber(value: unknown, min: number, max: number): number | null {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function isHttpsRequest(req: express.Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim() === 'https';
  }
  return Boolean(req.secure);
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_MAX_AGE_SEC}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function getAuthenticatedAccount(req: express.Request): StoredAccount | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const account = verifySessionToken(cookieToken);
    if (account) return account;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) {
      return verifySessionToken(bearerToken);
    }
  }
  return null;
}

function toPublicReport(r: StoredReport) {
  return {
    id: r.id,
    commodityId: r.commodityId,
    commodityName: r.commodityName,
    category: r.category,
    marketArea: r.marketArea,
    role: r.role,
    transactionType: r.transactionType,
    pricePerUnit: r.pricePerUnit,
    unit: r.unit,
    quantity: r.quantity,
    qualityGrade: r.qualityGrade,
    notes: r.notes,
    authorId: r.authorId,
    authorDisplay: r.authorDisplay,
    dateKey: r.dateKey,
    dailyLockKey: r.dailyLockKey,
    status: 'published',
    createdAtMs: r.createdAtMs,
    isCommunity: true,
  };
}

function shortLocationLabel(loc: string): string {
  const trimmed = loc.trim();
  const firstPart = trimmed.split(',')[0]?.trim() || trimmed;
  return firstPart.slice(0, 32);
}

interface LocationVerificationResult {
  isRural: boolean;
  classification: 'rural' | 'semi_urban' | 'urban';
  normalizedLocation: string;
  reason: string;
}

async function verifyFarmerLocation(location: string): Promise<LocationVerificationResult> {
  const lower = location.toLowerCase();
  const ruralKeywords = [
    'village',
    'vill',
    'gram',
    'panchayat',
    'gp',
    'mouza',
    'rural',
    'block',
    'farm',
    'khet',
    'bigha',
    'krishi',
    'p.o.',
    'p.s.',
    'singur',
    'amta',
    'bagnan',
    'domjur',
    'tarakeswar',
    'haringhata',
    'chakdaha',
    'memari',
    'kalna',
    'katwa',
    'uluberia rural',
    'baruipur rural',
    'bhangar',
    'rajarhat rural',
    'shampur',
    'shyampur',
    'udaynarayanpur',
    'jagatballavpur',
  ];
  const urbanMetroKeywords = [
    'kolkata',
    'calcutta',
    'salt lake',
    'bidhannagar',
    'new town',
    'newtown',
    'dum dum',
    'dumdum',
    'park street',
    'ballygunge',
    'alipore',
    'gariahat',
    'behala',
    'jadavpur',
    'tollygunge',
    'esplanade',
    'howrah municipal',
    'howrah city',
    'howrah station',
    'shibpur',
    'bally municipal',
    'durgapur',
    'asansol',
    'siliguri municipal',
    'siliguri city',
    'mumbai',
    'delhi',
    'new delhi',
    'bengaluru',
    'bangalore',
    'chennai',
    'hyderabad',
    'pune',
    'ahmedabad',
    'jaipur',
    'lucknow',
    'surat',
    'nagpur',
    'indore',
    'thane',
    'bhopal',
    'patna',
    'vadodara',
    'ghaziabad',
    'ludhiana',
    'agra',
    'nashik',
    'faridabad',
    'noida',
    'gurugram',
    'gurgaon',
    'chandigarh',
    'kochi',
    'coimbatore',
    'visakhapatnam',
    'sector v',
    'sector 5',
    'municipal corporation',
    'apartment',
    'flat no',
    'housing complex',
  ];

  const hasExplicitRural = ruralKeywords.some((kw) => lower.includes(kw));
  const matchesUrbanCore = urbanMetroKeywords.some((kw) => lower.includes(kw));

  if (matchesUrbanCore && !hasExplicitRural) {
    return {
      isRural: false,
      classification: 'urban',
      normalizedLocation: location,
      reason: `"${location}" appears to be an urban or municipal area. Farmer registration is restricted to rural agricultural regions.`,
    };
  }

  const ai = createGemini();
  if (!ai) {
    return {
      isRural: hasExplicitRural && !matchesUrbanCore,
      classification: hasExplicitRural ? 'rural' : 'urban',
      normalizedLocation: location,
      reason: hasExplicitRural
        ? 'Accepted as rural location.'
        : 'Please specify a rural village, gram panchayat, or agricultural block.',
    };
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'You verify whether a user-entered Indian location is a rural/agricultural area (eligible for farmer registration) or an urban/metro/municipal city area (ineligible). Be strict about rejecting city cores, metro neighborhoods, apartments, and municipal wards. Accept genuine villages, gram panchayats, rural blocks, and farming belts (e.g., Singur, Amta, Bagnan, Domjur, Memari, Tarakeswar, Haringhata, Rural Howrah). Respond strictly in JSON.',
    input: `Classify this location for farmer registration eligibility: "${location}".`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          isRural: { type: 'boolean' },
          classification: { type: 'string', enum: ['rural', 'semi_urban', 'urban'] },
          normalizedLocation: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['isRural', 'classification', 'normalizedLocation', 'reason'],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Location verification returned empty result.');
  }

  const parsed = JSON.parse(text);
  const isAllowed = Boolean(parsed.isRural) && parsed.classification !== 'urban';
  const classification: 'rural' | 'semi_urban' | 'urban' =
    parsed.classification === 'rural' || parsed.classification === 'semi_urban' || parsed.classification === 'urban'
      ? parsed.classification
      : isAllowed
        ? 'rural'
        : 'urban';
  return {
    isRural: isAllowed,
    classification,
    normalizedLocation: clipString(parsed.normalizedLocation, 140) || location,
    reason:
      clipString(parsed.reason, 220) ||
      (isAllowed ? 'Verified rural location.' : 'Urban area restricted for farmers.'),
  };
}

async function main() {
  loadStore();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, name: 'Pricexact' });
  });

  // ---- Direct Mobile Auth Routes (NO Google Sign-In required) ----
  app.get('/api/auth/session', (req, res) => {
    const account = getAuthenticatedAccount(req);
    res.json({ account: account ? toPublicAccount(account) : null });
  });

  app.post('/api/auth/register', async (req, res) => {
    const body = req.body ?? {};
    const role = body.role === 'farmer' ? 'farmer' : body.role === 'customer' ? 'customer' : null;
    if (!role) {
      res.status(400).json({ error: 'INVALID_ROLE', message: 'Choose Farmer or Customer.' });
      return;
    }

    const mobileCheck = normalizeServerMobile(body.mobileNumber);
    if (!mobileCheck.valid) {
      res.status(400).json({
        error: 'INVALID_MOBILE',
        message: mobileCheck.error || 'Enter a valid mobile number.',
      });
      return;
    }

    const store = loadStore();
    const mobileHash = hashMobile(mobileCheck.normalized);
    const existing = store.accounts.find((a) => a.mobileHash === mobileHash);
    if (existing) {
      res.status(409).json({
        error: 'DUPLICATE_MOBILE',
        message: 'This mobile number is already registered with another account.',
      });
      return;
    }

    let locationText = '';
    let locationType: 'rural' | 'not_required' = 'not_required';
    let verifiedReason = 'Registered with mobile number only.';
    let displayLabel = 'Customer';

    if (role === 'farmer') {
      const rawLoc = clipString(body.location, 140);
      if (rawLoc.length < 4) {
        res.status(400).json({
          error: 'LOCATION_REQUIRED',
          message: 'Farmers must enter their rural village, block, or gram panchayat location.',
        });
        return;
      }

      try {
        const verification = await verifyFarmerLocation(rawLoc);
        if (!verification.isRural) {
          res.status(400).json({
            error: 'URBAN_LOCATION',
            classification: verification.classification,
            reason: verification.reason,
            message: verification.reason,
          });
          return;
        }
        locationText = verification.normalizedLocation.slice(0, 140);
        locationType = 'rural';
        verifiedReason = verification.reason.slice(0, 240);
        displayLabel = `Farmer · ${shortLocationLabel(locationText)}`;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unable to verify farmer location.';
        res.status(502).json({ error: 'VERIFY_FAILED', message });
        return;
      }
    }

    const account: StoredAccount = {
      id: `u_${crypto.randomBytes(8).toString('hex')}`,
      role,
      mobileHash,
      mobileMasked: maskMobileNumber(mobileCheck.normalized),
      displayLabel,
      locationText,
      locationType,
      verifiedReason,
      createdAt: new Date().toISOString(),
    };

    store.accounts.push(account);
    saveStore();

    const token = signSessionToken(account.id);
    setSessionCookie(req, res, token);
    res.status(201).json({
      account: toPublicAccount(account),
      token,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body ?? {};
    const mobileCheck = normalizeServerMobile(body.mobileNumber);
    if (!mobileCheck.valid) {
      res.status(400).json({
        error: 'INVALID_MOBILE',
        message: mobileCheck.error || 'Enter a valid mobile number.',
      });
      return;
    }

    const store = loadStore();
    const mobileHash = hashMobile(mobileCheck.normalized);
    const account = store.accounts.find((a) => a.mobileHash === mobileHash);
    if (!account) {
      res.status(404).json({
        error: 'ACCOUNT_NOT_FOUND',
        message: 'No account found with this mobile number. Please register first.',
      });
      return;
    }

    const token = signSessionToken(account.id);
    setSessionCookie(req, res, token);
    res.json({
      account: toPublicAccount(account),
      token,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ---- Public Price Reports (no login required to read) ----
  app.get('/api/reports', (_req, res) => {
    const store = loadStore();
    const reports = [...store.reports]
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 120)
      .map(toPublicReport);
    res.json({ reports });
  });

  app.post('/api/reports', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      res.status(401).json({
        error: 'AUTH_REQUIRED',
        message: 'Register with your mobile number before submitting a price report.',
      });
      return;
    }

    const body = req.body ?? {};
    const commodityId = clipString(body.commodityId, 64);
    const commodityName = clipString(body.commodityName, 80);
    const category = clipString(body.category, 60) || 'Vegetables';
    const marketArea = clipString(body.marketArea, 80);
    const pricePerUnit = boundNumber(body.pricePerUnit, 1, 250000);
    const quantity = boundNumber(body.quantity, 0.1, 500000);
    const rawUnit = clipString(body.unit, 20);
    const unit = ['kg', 'quintal', 'dozen', 'litre'].includes(rawUnit) ? rawUnit : 'kg';
    const rawGrade = clipString(body.qualityGrade, 20);
    const qualityGrade: 'grade_a' | 'standard' | 'bulk' =
      rawGrade === 'grade_a' || rawGrade === 'bulk' ? rawGrade : 'standard';
    const notes = clipString(body.notes, 280);

    if (!commodityId || !commodityName || !marketArea || pricePerUnit === null || quantity === null) {
      res.status(400).json({
        error: 'INVALID_REPORT',
        message: 'Provide valid commodity, market area, price per unit, and quantity.',
      });
      return;
    }

    const store = loadStore();
    const dateKey = getISTDateKeyServer();
    const dailyLockKey = createDailyLockKey(account.id, dateKey, marketArea, commodityId);
    const existing = store.reports.find((r) => r.dailyLockKey === dailyLockKey);
    if (existing) {
      res.status(409).json({
        error: 'DAILY_LIMIT_REACHED',
        message: 'You already submitted a price for this commodity at this market today.',
        existingReport: toPublicReport(existing),
      });
      return;
    }

    const now = Date.now();
    const role: 'farmer' | 'consumer' = account.role === 'farmer' ? 'farmer' : 'consumer';
    const report: StoredReport = {
      id: `rpt_${crypto.randomBytes(6).toString('hex')}_${now}`,
      commodityId,
      commodityName,
      category,
      marketArea,
      role,
      transactionType: role === 'farmer' ? 'sold' : 'bought',
      pricePerUnit: Number(pricePerUnit.toFixed(2)),
      unit,
      quantity: Number(quantity.toFixed(2)),
      qualityGrade,
      notes,
      authorId: account.id,
      authorDisplay: account.displayLabel,
      dateKey,
      dailyLockKey,
      createdAtMs: now,
      updatedAtMs: now,
    };

    store.reports.unshift(report);
    saveStore();
    res.status(201).json({ report: toPublicReport(report) });
  });

  app.patch('/api/reports/:id', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Please register or log in first.' });
      return;
    }

    const store = loadStore();
    const report = store.reports.find((r) => r.id === req.params.id);
    if (!report) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Report not found.' });
      return;
    }
    if (report.authorId !== account.id) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'You can only edit your own reports.' });
      return;
    }

    const body = req.body ?? {};
    const pricePerUnit = boundNumber(body.pricePerUnit, 1, 250000);
    const quantity = boundNumber(body.quantity, 0.1, 500000);
    const rawGrade = clipString(body.qualityGrade, 20);
    const qualityGrade: 'grade_a' | 'standard' | 'bulk' =
      rawGrade === 'grade_a' || rawGrade === 'bulk' ? rawGrade : report.qualityGrade;
    const notes = typeof body.notes === 'string' ? clipString(body.notes, 280) : report.notes;

    if (pricePerUnit === null || quantity === null) {
      res.status(400).json({ error: 'INVALID_REPORT', message: 'Enter valid price and quantity.' });
      return;
    }

    report.pricePerUnit = Number(pricePerUnit.toFixed(2));
    report.quantity = Number(quantity.toFixed(2));
    report.qualityGrade = qualityGrade;
    report.notes = notes;
    report.updatedAtMs = Date.now();
    saveStore();

    res.json({ report: toPublicReport(report) });
  });

  app.delete('/api/reports/:id', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Please register or log in first.' });
      return;
    }

    const store = loadStore();
    const idx = store.reports.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Report not found.' });
      return;
    }
    if (store.reports[idx].authorId !== account.id) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'You can only delete your own reports.' });
      return;
    }

    store.reports.splice(idx, 1);
    saveStore();
    res.json({ ok: true });
  });

  // ---- Private Saved Predictions ----
  app.get('/api/predictions', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      res.json({ predictions: [] });
      return;
    }
    const store = loadStore();
    const predictions = store.predictions
      .filter((p) => p.ownerId === account.id)
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 40);
    res.json({ predictions });
  });

  app.post('/api/predictions', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Register or log in to save forecasts.' });
      return;
    }

    const body = req.body ?? {};
    const commodityId = clipString(body.commodityId, 64);
    const commodityName = clipString(body.commodityName, 80);
    const marketArea = clipString(body.marketArea, 80);
    const horizonDays = Math.round(boundNumber(body.horizonDays, 1, 90) ?? 7);
    const direction =
      body.direction === 'up' || body.direction === 'down' ? body.direction : 'stable';
    const currentPrice = boundNumber(body.currentPrice, 0.5, 250000);
    const predictedMin = boundNumber(body.predictedMin, 0.5, 250000);
    const predictedMax = boundNumber(body.predictedMax, 0.5, 250000);
    const expectedChangePct = boundNumber(body.expectedChangePct, -90, 300) ?? 0;
    const confidence =
      body.confidence === 'low' || body.confidence === 'high' ? body.confidence : 'medium';
    const summary = clipString(body.summary, 600);
    const keyFactors = Array.isArray(body.keyFactors)
      ? body.keyFactors.slice(0, 8).map((f: unknown) => clipString(f, 240)).filter(Boolean)
      : ['Based on historical price series.'];

    if (!commodityId || !commodityName || !marketArea || currentPrice === null || predictedMin === null || predictedMax === null) {
      res.status(400).json({ error: 'INVALID_PREDICTION', message: 'Incomplete prediction payload.' });
      return;
    }

    const store = loadStore();
    const pred: StoredPrediction = {
      id: `prd_${crypto.randomBytes(6).toString('hex')}_${Date.now()}`,
      commodityId,
      commodityName,
      marketArea,
      horizonDays,
      direction,
      currentPrice,
      predictedMin,
      predictedMax: Math.max(predictedMin, predictedMax),
      expectedChangePct,
      confidence,
      summary,
      keyFactors: keyFactors.length ? keyFactors : ['Based on historical price series.'],
      ownerId: account.id,
      createdAtMs: Date.now(),
    };

    store.predictions.unshift(pred);
    saveStore();
    res.status(201).json({ prediction: pred });
  });

  app.delete('/api/predictions/:id', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Please register or log in first.' });
      return;
    }

    const store = loadStore();
    const idx = store.predictions.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Saved forecast not found.' });
      return;
    }
    if (store.predictions[idx].ownerId !== account.id) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'You can only delete your own saved forecasts.' });
      return;
    }

    store.predictions.splice(idx, 1);
    saveStore();
    res.json({ ok: true });
  });

  app.post('/api/translate', async (req, res) => {
    const ai = createGemini();
    if (!ai) {
      res.status(503).json({
        error: 'Translation service is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const targetLanguage = clipString(body.targetLanguage, 40);
    const languageName = clipString(body.languageName, 60) || targetLanguage;
    const rawEntries = body.entries;

    if (!languageName || !rawEntries || typeof rawEntries !== 'object' || Array.isArray(rawEntries)) {
      res.status(400).json({ error: 'Provide languageName and entries dictionary.' });
      return;
    }

    const keys = Object.keys(rawEntries).slice(0, 140);
    const sanitized: Record<string, string> = {};
    for (const k of keys) {
      const val = rawEntries[k];
      if (typeof val === 'string' && val.length <= 400) {
        sanitized[k] = val;
      }
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a precise UI localization translator for an agricultural market pricing app called Pricexact. Translate all JSON values naturally into the target language while keeping JSON keys exact, preserving currency symbol ₹, numbers, and short UI phrasing.',
        input: `Translate every value in this JSON object into ${languageName} (code: ${targetLanguage}). Return ONLY valid JSON with the exact same keys.\n\n${JSON.stringify(sanitized)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
        },
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Empty translation returned.' });
        return;
      }

      const translated = JSON.parse(text);
      res.json({
        targetLanguage,
        languageName,
        translated,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Translation failed.';
      console.error('/api/translate error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/verify-farmer-location', async (req, res) => {
    const body = req.body ?? {};
    const location = clipString(body.location, 140);

    if (location.length < 4) {
      res.status(400).json({
        error: 'Enter your village, block, or rural area location (at least 4 characters).',
      });
      return;
    }

    try {
      const result = await verifyFarmerLocation(location);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to verify location.';
      console.error('/api/verify-farmer-location error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/predict', async (req, res) => {
    const ai = createGemini();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const commodityName = clipString(body.commodityName, 80);
    const category = clipString(body.category, 60);
    const marketArea = clipString(body.marketArea, 80);
    const district = clipString(body.district, 80);
    const unit = clipString(body.unit, 20) || 'kg';
    const currentPrice = boundNumber(body.currentPrice, 1, 250000);
    const wholesalePrice = boundNumber(body.wholesalePrice, 1, 250000);
    const farmGatePrice = boundNumber(body.farmGatePrice, 1, 250000);
    const horizonDays = Math.round(boundNumber(body.horizonDays, 3, 30) ?? 7);

    if (!commodityName || !marketArea || currentPrice === null) {
      res.status(400).json({ error: 'Provide commodityName, marketArea, and currentPrice.' });
      return;
    }

    const history = Array.isArray(body.history)
      ? body.history.slice(-14).map((row: Record<string, unknown>) => ({
          date: clipString(row?.date, 20),
          retail: boundNumber(row?.retail, 0, 250000),
          wholesale: boundNumber(row?.wholesale, 0, 250000),
          farm: boundNumber(row?.farm, 0, 250000),
        }))
      : [];

    const crowdReports = Array.isArray(body.crowdReports)
      ? body.crowdReports.slice(0, 20).map((row: Record<string, unknown>) => ({
          role: row?.role === 'farmer' ? 'farmer' : 'consumer',
          transactionType: row?.transactionType === 'sold' ? 'sold' : 'bought',
          pricePerUnit: boundNumber(row?.pricePerUnit, 0, 250000),
          quantity: boundNumber(row?.quantity, 0, 500000),
          qualityGrade: clipString(row?.qualityGrade, 20),
          notes: clipString(row?.notes, 180),
        }))
      : [];

    const externalBrief = clipString(body.externalBrief, 1200);

    const farmerRates = crowdReports
      .filter((item: { role: string; pricePerUnit: number | null }) => item.role === 'farmer' && item.pricePerUnit !== null)
      .map((item: { pricePerUnit: number | null }) => item.pricePerUnit as number);
    const consumerRates = crowdReports
      .filter((item: { role: string; pricePerUnit: number | null }) => item.role === 'consumer' && item.pricePerUnit !== null)
      .map((item: { pricePerUnit: number | null }) => item.pricePerUnit as number);

    const avgFarmerCrowd = farmerRates.length
      ? Number((farmerRates.reduce((sum: number, v: number) => sum + v, 0) / farmerRates.length).toFixed(2))
      : null;
    const avgConsumerCrowd = consumerRates.length
      ? Number((consumerRates.reduce((sum: number, v: number) => sum + v, 0) / consumerRates.length).toFixed(2))
      : null;

    const lines = [
      `Target item: ${commodityName} (${category || 'Agricultural produce'})`,
      `Market area: ${marketArea}${district ? `, ${district}` : ''}`,
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      `Current INR/${unit} benchmarks — Retail: ${currentPrice}, Wholesale: ${wholesalePrice ?? 'n/a'}, Farm-gate: ${farmGatePrice ?? 'n/a'}`,
      `Forecast window: ${horizonDays} days`,
      `Historical 14-day observations: ${JSON.stringify(history)}`,
      `Local farmer/consumer reports (${crowdReports.length} entries, avgFarmer=${avgFarmerCrowd ?? 'n/a'}, avgConsumer=${avgConsumerCrowd ?? 'n/a'}): ${JSON.stringify(crowdReports)}`,
      externalBrief ? `External market brief: ${externalBrief}` : '',
      `Return JSON with direction ("up" if expectedChangePct > 1.5, "down" if < -1.5, else "stable"), expectedChangePct, predictedMin, predictedMax, confidence, summary (2-3 crisp sentences), keyFactors (3-5 short bullets), farmerAdvice, consumerAdvice, and dailyProjection containing exactly ${horizonDays} items from dayOffset 1 to ${horizonDays}.`,
    ].filter(Boolean);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You forecast regional agricultural commodity prices for West Bengal and Indian markets. Stay grounded in the provided historical curve, farm-to-retail spread, crowd reports, and external context. Respond strictly with valid JSON matching the schema.',
        input: lines.join('\n\n'),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              direction: { type: 'string', enum: ['up', 'down', 'stable'] },
              expectedChangePct: { type: 'number' },
              predictedMin: { type: 'number' },
              predictedMax: { type: 'number' },
              confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
              summary: { type: 'string' },
              keyFactors: {
                type: 'array',
                items: { type: 'string' },
              },
              farmerAdvice: { type: 'string' },
              consumerAdvice: { type: 'string' },
              dailyProjection: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    dayOffset: { type: 'integer' },
                    label: { type: 'string' },
                    expected: { type: 'number' },
                    low: { type: 'number' },
                    high: { type: 'number' },
                  },
                  required: ['dayOffset', 'label', 'expected', 'low', 'high'],
                },
              },
            },
            required: [
              'direction',
              'expectedChangePct',
              'predictedMin',
              'predictedMax',
              'confidence',
              'summary',
              'keyFactors',
              'farmerAdvice',
              'consumerAdvice',
              'dailyProjection',
            ],
          },
        },
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Empty forecast returned from model.' });
        return;
      }

      const payload = JSON.parse(text);
      res.json({
        ...payload,
        generatedAt: new Date().toISOString(),
        dataSignals: {
          historyPoints: history.length,
          crowdReportsUsed: crowdReports.length,
          avgFarmerCrowd,
          avgConsumerCrowd,
          includedExternalBrief: Boolean(externalBrief),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Prediction failed.';
      console.error('/api/predict error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/predict-region', async (req, res) => {
    const ai = createGemini();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const marketArea = clipString(body.marketArea, 80);
    const district = clipString(body.district, 80);
    const horizonDays = Math.round(boundNumber(body.horizonDays, 3, 30) ?? 7);
    const externalBrief = clipString(body.externalBrief, 1200);
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 12) : [];

    if (!marketArea || rawItems.length === 0) {
      res.status(400).json({ error: 'Provide marketArea and at least one commodity item.' });
      return;
    }

    const items = rawItems
      .map((entry: Record<string, unknown>) => ({
        commodityId: clipString(entry?.commodityId, 64),
        commodityName: clipString(entry?.commodityName, 80),
        category: clipString(entry?.category, 60),
        unit: clipString(entry?.unit, 20) || 'kg',
        currentPrice: boundNumber(entry?.currentPrice, 1, 250000),
        wholesalePrice: boundNumber(entry?.wholesalePrice, 1, 250000),
        farmGatePrice: boundNumber(entry?.farmGatePrice, 1, 250000),
        change7dPct: boundNumber(entry?.change7dPct, -90, 200) ?? 0,
        crowdCount: Math.round(boundNumber(entry?.crowdCount, 0, 1000) ?? 0),
        avgFarmerCrowd: boundNumber(entry?.avgFarmerCrowd, 0, 250000),
        avgConsumerCrowd: boundNumber(entry?.avgConsumerCrowd, 0, 250000),
      }))
      .filter((item: { commodityId: string; commodityName: string; currentPrice: number | null }) =>
        Boolean(item.commodityId && item.commodityName && item.currentPrice !== null),
      );

    if (items.length === 0) {
      res.status(400).json({ error: 'No valid commodity items provided.' });
      return;
    }

    const promptParts = [
      `Regional market outlook scan for ${marketArea}${district ? `, ${district}` : ''}, India.`,
      `Forecast horizon: next ${horizonDays} days starting ${new Date().toISOString().slice(0, 10)}.`,
      `Commodity snapshots (INR per unit): ${JSON.stringify(items)}`,
      externalBrief ? `External market brief: ${externalBrief}` : '',
      'For every item listed, classify direction as "up" (expectedChangePct > 1.5), "down" (expectedChangePct < -1.5), or "stable" (within -1.5% to +1.5%), estimate predictedMin and predictedMax retail prices, set confidence ("low", "medium", or "high"), and give a single concise factual reason grounded in the historical move, farm-to-retail gap, crowd observations, or external brief. Also provide a 2-sentence marketSummary covering the overall region.',
    ].filter(Boolean);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are Pricexact, a regional agricultural commodity analyst covering West Bengal and Indian mandis. Produce calibrated, non-exaggerated short-term forecasts strictly in JSON matching the requested schema.',
        input: promptParts.join('\n\n'),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              marketSummary: { type: 'string' },
              forecasts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    commodityId: { type: 'string' },
                    direction: { type: 'string', enum: ['up', 'down', 'stable'] },
                    expectedChangePct: { type: 'number' },
                    predictedMin: { type: 'number' },
                    predictedMax: { type: 'number' },
                    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
                    driver: { type: 'string' },
                  },
                  required: [
                    'commodityId',
                    'direction',
                    'expectedChangePct',
                    'predictedMin',
                    'predictedMax',
                    'confidence',
                    'driver',
                  ],
                },
              },
            },
            required: ['marketSummary', 'forecasts'],
          },
        },
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Empty regional outlook returned from model.' });
        return;
      }

      const parsed = JSON.parse(text);
      res.json({
        marketArea,
        horizonDays,
        marketSummary: parsed.marketSummary,
        forecasts: Array.isArray(parsed.forecasts) ? parsed.forecasts : [],
        generatedAt: new Date().toISOString(),
        includedExternalBrief: Boolean(externalBrief),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Regional prediction failed.';
      console.error('/api/predict-region error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/external-feeds', async (req, res) => {
    const ai = createGemini();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const marketArea = clipString(body.marketArea, 80) || 'Howrah Dakshin';
    const commodityName = clipString(body.commodityName, 80);
    const state = clipString(body.state, 60) || 'West Bengal';

    const topic = commodityName
      ? `${commodityName} mandi wholesale and retail price trends in ${marketArea}, ${state}`
      : `vegetable rice potato onion mandi price updates in ${marketArea}, ${state}`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Summarize recent agricultural market rates, mandi arrivals, seasonal supply pressure, and weather/transport notes in clear, factual short paragraphs suitable for traders, farmers, and households.',
        input: `Gather latest agricultural market reports and news for ${topic}, India as of ${new Date().toISOString().slice(0, 10)}.`,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const byUrl = new Map<string, { url: string; title: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !byUrl.has(ann.url)) {
                  byUrl.set(ann.url, {
                    url: ann.url,
                    title: ann.title || ann.url,
                  });
                }
              }
            }
          }
        }
      }

      res.json({
        brief: interaction.output_text?.trim() || 'No recent market brief found.',
        sources: Array.from(byUrl.values()).slice(0, 8),
        marketArea,
        commodityName: commodityName || 'All Commodities',
        fetchedAt: new Date().toISOString(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to retrieve external feeds.';
      console.error('/api/external-feeds error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pricexact listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
