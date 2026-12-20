export type CommodityCategory =
  | 'Vegetables'
  | 'Grains & Rice'
  | 'Pulses'
  | 'Spices & Aromatics'
  | 'Fruits'
  | 'Oilseeds & Oils';

export type PriceUnit = 'kg' | 'quintal' | 'dozen' | 'litre';
export type TrendDirection = 'up' | 'down' | 'stable';
export type ReportRole = 'farmer' | 'consumer';
export type TransactionType = 'sold' | 'bought';
export type QualityGrade = 'grade_a' | 'standard' | 'bulk';
export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface MarketArea {
  id: string;
  name: string;
  district: string;
  state: string;
  marketType: 'Wholesale & Retail' | 'Terminal Mandi' | 'Regulated Market' | 'Retail Bazaar';
  priceFactor: number;
  arrivalNote: string;
  coordinatesLabel: string;
  keyCommodities: string[];
}

export interface PricePoint {
  date: string;
  retail: number;
  wholesale: number;
  farm: number;
}

export interface CommoditySeed {
  id: string;
  name: string;
  localName: string;
  category: CommodityCategory;
  unit: PriceUnit;
  baseRetail: number;
  baseWholesale: number;
  baseFarm: number;
  volatility: number;
  seasonalityBias: number; // positive tends up, negative tends down
  imageKey: 'potato' | 'produce' | 'grain';
  supplyNote: string;
  externalSources: string[];
}

export interface ComputedCommodityMarketView {
  commodity: CommoditySeed;
  retailPrice: number;
  wholesalePrice: number;
  farmGatePrice: number;
  change7dPct: number;
  change1dPct: number;
  trend: TrendDirection;
  farmToRetailSpreadPct: number;
  crowdReportCount: number;
  avgFarmerCrowd: number | null;
  avgConsumerCrowd: number | null;
  history: PricePoint[];
  effectiveRetailPrice: number;
  lastUpdatedLabel: string;
}

export interface PriceReport {
  id: string;
  commodityId: string;
  commodityName: string;
  category: CommodityCategory;
  marketArea: string;
  role: ReportRole;
  transactionType: TransactionType;
  pricePerUnit: number;
  unit: PriceUnit;
  quantity: number;
  qualityGrade: QualityGrade;
  notes: string;
  authorId: string;
  authorDisplay: string;
  dateKey?: string;
  dailyLockKey?: string;
  status: 'published';
  createdAtMs: number;
  isCommunity?: boolean;
}

export interface DailyProjectionPoint {
  dayOffset: number;
  label: string;
  expected: number;
  low: number;
  high: number;
}

export interface PredictionResult {
  direction: TrendDirection;
  expectedChangePct: number;
  predictedMin: number;
  predictedMax: number;
  confidence: ConfidenceLevel;
  summary: string;
  keyFactors: string[];
  farmerAdvice: string;
  consumerAdvice: string;
  dailyProjection: DailyProjectionPoint[];
  generatedAt: string;
  dataSignals: {
    historyPoints: number;
    crowdReportsUsed: number;
    avgFarmerCrowd: number | null;
    avgConsumerCrowd: number | null;
    includedExternalBrief: boolean;
  };
}

export interface SavedPredictionDoc {
  id: string;
  commodityId: string;
  commodityName: string;
  marketArea: string;
  horizonDays: number;
  direction: TrendDirection;
  currentPrice: number;
  predictedMin: number;
  predictedMax: number;
  expectedChangePct: number;
  confidence: ConfidenceLevel;
  summary: string;
  keyFactors: string[];
  ownerId: string;
  createdAtMs: number;
}

export interface ExternalFeedResult {
  brief: string;
  sources: Array<{ url: string; title: string }>;
  marketArea: string;
  commodityName: string;
  fetchedAt: string;
}

export interface RegionalForecastItem {
  commodityId: string;
  direction: TrendDirection;
  expectedChangePct: number;
  predictedMin: number;
  predictedMax: number;
  confidence: ConfidenceLevel;
  driver: string;
}

export interface RegionalForecastResponse {
  marketArea: string;
  horizonDays: number;
  marketSummary: string;
  forecasts: RegionalForecastItem[];
  generatedAt: string;
  includedExternalBrief: boolean;
}

