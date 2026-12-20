import {
  CommodityCategory,
  CommoditySeed,
  ComputedCommodityMarketView,
  MarketArea,
  PricePoint,
  PriceReport,
  TrendDirection,
} from '../types/market';

export const CATEGORY_LIST: CommodityCategory[] = [
  'Vegetables',
  'Grains & Rice',
  'Pulses',
  'Spices & Aromatics',
  'Fruits',
  'Oilseeds & Oils',
];

export const MARKET_AREAS: MarketArea[] = [
  {
    id: 'howrah-dakshin',
    name: 'Howrah Dakshin',
    district: 'Howrah',
    state: 'West Bengal',
    marketType: 'Wholesale & Retail',
    priceFactor: 1.0,
    arrivalNote: 'Strong morning arrivals from Hooghly and Uluberia belts',
    coordinatesLabel: '22.57° N, 88.32° E',
    keyCommodities: ['Potato (Jyoti)', 'Onion (Nasik Red)', 'Green Chili', 'Miniket Rice'],
  },
  {
    id: 'sealdah-koley',
    name: 'Sealdah Koley',
    district: 'Kolkata',
    state: 'West Bengal',
    marketType: 'Terminal Mandi',
    priceFactor: 0.96,
    arrivalNote: 'Primary wholesale distribution hub feeding central Kolkata',
    coordinatesLabel: '22.56° N, 88.37° E',
    keyCommodities: ['Tomato (Hybrid)', 'Potato (Chandramukhi)', 'Ginger', 'Banana (Singapuri)'],
  },
  {
    id: 'shyambazar',
    name: 'Shyambazar Bazaar',
    district: 'Kolkata North',
    state: 'West Bengal',
    marketType: 'Retail Bazaar',
    priceFactor: 1.06,
    arrivalNote: 'Steady retail footfall; slightly higher morning handling markup',
    coordinatesLabel: '22.60° N, 88.37° E',
    keyCommodities: ['Brinjal', 'Okra (Bhindi)', 'Gobindobhog Rice', 'Mustard Oil'],
  },
  {
    id: 'gariahat',
    name: 'Gariahat Market',
    district: 'Kolkata South',
    state: 'West Bengal',
    marketType: 'Retail Bazaar',
    priceFactor: 1.12,
    arrivalNote: 'Premium household retail grading increases top-end quotes',
    coordinatesLabel: '22.52° N, 88.36° E',
    keyCommodities: ['Garlic', 'Cauliflower', 'Coriander Leaves', 'Apple (Kinnaur)'],
  },
  {
    id: 'burdwan-sadar',
    name: 'Burdwan Sadar',
    district: 'Purba Bardhaman',
    state: 'West Bengal',
    marketType: 'Regulated Market',
    priceFactor: 0.89,
    arrivalNote: 'Direct rice & potato surplus hub with tighter farm-to-mandi gap',
    coordinatesLabel: '23.23° N, 87.86° E',
    keyCommodities: ['Miniket Rice', 'Swarna Rice', 'Potato (Jyoti)', 'Mustard Seed'],
  },
  {
    id: 'kalyani',
    name: 'Kalyani Regulated',
    district: 'Nadia',
    state: 'West Bengal',
    marketType: 'Regulated Market',
    priceFactor: 0.92,
    arrivalNote: 'Direct farm-lot vegetables from Haringhata and Chakdaha',
    coordinatesLabel: '22.97° N, 88.43° E',
    keyCommodities: ['Pointed Gourd (Potol)', 'Okra (Bhindi)', 'Green Chili', 'Papaya'],
  },
  {
    id: 'siliguri',
    name: 'Siliguri Regulated',
    district: 'Darjeeling',
    state: 'West Bengal',
    marketType: 'Terminal Mandi',
    priceFactor: 0.94,
    arrivalNote: 'North Bengal gateway handling hill ginger, cardamom, and pulses',
    coordinatesLabel: '26.72° N, 88.40° E',
    keyCommodities: ['Ginger', 'Tomato (Hybrid)', 'Turmeric', 'Masoor Dal'],
  },
  {
    id: 'baruipur',
    name: 'Baruipur Haat',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    marketType: 'Wholesale & Retail',
    priceFactor: 0.9,
    arrivalNote: 'Orchard-adjacent market known for guava, greens, and gourds',
    coordinatesLabel: '22.36° N, 88.43° E',
    keyCommodities: ['Guava', 'Pointed Gourd (Potol)', 'Brinjal', 'Banana (Singapuri)'],
  },
];

export const COMMODITIES: CommoditySeed[] = [
  {
    id: 'potato-jyoti',
    name: 'Potato (Jyoti)',
    localName: 'Aloo Jyoti',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 28,
    baseWholesale: 21,
    baseFarm: 15,
    volatility: 0.045,
    seasonalityBias: 0.012,
    imageKey: 'potato',
    supplyNote: 'Cold storage releases from Hooghly and Bankura regulate weekly supply.',
    externalSources: ['WB Agri Marketing Dept', 'Agmarknet', 'Hooghly Cold Storage Guild'],
  },
  {
    id: 'potato-chandramukhi',
    name: 'Potato (Chandramukhi)',
    localName: 'Chandramukhi Aloo',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 36,
    baseWholesale: 29,
    baseFarm: 22,
    volatility: 0.038,
    seasonalityBias: 0.018,
    imageKey: 'potato',
    supplyNote: 'Premium table variety seeing steady household demand in Howrah.',
    externalSources: ['Agmarknet', 'Howrah Mandi Bulletin'],
  },
  {
    id: 'onion-red',
    name: 'Onion (Nasik Red)',
    localName: 'Peyaj',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 46,
    baseWholesale: 37,
    baseFarm: 26,
    volatility: 0.075,
    seasonalityBias: 0.035,
    imageKey: 'produce',
    supplyNote: 'Rail rake arrivals from Maharashtra and freight cost shifts drive sharp swings.',
    externalSources: ['NAFED Dispatch', 'Agmarknet', 'Sealdah Terminal Log'],
  },
  {
    id: 'tomato-hybrid',
    name: 'Tomato (Hybrid)',
    localName: 'Bilati Tomato',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 38,
    baseWholesale: 28,
    baseFarm: 19,
    volatility: 0.095,
    seasonalityBias: -0.028,
    imageKey: 'produce',
    supplyNote: 'Winter local harvests from Nadia and North 24 Parganas are easing spot prices.',
    externalSources: ['WB Agri Marketing Dept', 'Kalyani Mandi Feed'],
  },
  {
    id: 'green-chili',
    name: 'Green Chili',
    localName: 'Kancha Lonka',
    category: 'Spices & Aromatics',
    unit: 'kg',
    baseRetail: 88,
    baseWholesale: 68,
    baseFarm: 48,
    volatility: 0.085,
    seasonalityBias: 0.022,
    imageKey: 'produce',
    supplyNote: 'Sensitive to overnight humidity and morning transport turnaround.',
    externalSources: ['Agmarknet', 'Local Trader Survey'],
  },
  {
    id: 'brinjal',
    name: 'Brinjal (Eggplant)',
    localName: 'Begun',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 44,
    baseWholesale: 32,
    baseFarm: 22,
    volatility: 0.06,
    seasonalityBias: -0.015,
    imageKey: 'produce',
    supplyNote: 'Strong local supply across Howrah and Amta keeps retail quotes balanced.',
    externalSources: ['WB Agri Marketing Dept', 'Howrah Mandi Bulletin'],
  },
  {
    id: 'pointed-gourd',
    name: 'Pointed Gourd (Potol)',
    localName: 'Potol',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 56,
    baseWholesale: 42,
    baseFarm: 30,
    volatility: 0.065,
    seasonalityBias: 0.026,
    imageKey: 'produce',
    supplyNote: 'Off-season lots coming from river-belt plots command firmer rates.',
    externalSources: ['Agmarknet', 'Baruipur Haat Report'],
  },
  {
    id: 'okra-bhindi',
    name: 'Okra (Bhindi)',
    localName: 'Dherosh',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 52,
    baseWholesale: 39,
    baseFarm: 27,
    volatility: 0.055,
    seasonalityBias: 0.01,
    imageKey: 'produce',
    supplyNote: 'Steady early-morning inflow from Bagnan and Uluberia.',
    externalSources: ['Howrah Mandi Bulletin', 'Agmarknet'],
  },
  {
    id: 'cauliflower',
    name: 'Cauliflower',
    localName: 'Phulkopi',
    category: 'Vegetables',
    unit: 'kg',
    baseRetail: 34,
    baseWholesale: 24,
    baseFarm: 16,
    volatility: 0.072,
    seasonalityBias: -0.032,
    imageKey: 'produce',
    supplyNote: 'Peak winter output from Hooghly keeps wholesale lots affordable.',
    externalSources: ['WB Agri Marketing Dept', 'Agmarknet'],
  },
  {
    id: 'miniket-rice',
    name: 'Miniket Rice',
    localName: 'Miniket Chal',
    category: 'Grains & Rice',
    unit: 'kg',
    baseRetail: 58,
    baseWholesale: 51,
    baseFarm: 41,
    volatility: 0.018,
    seasonalityBias: 0.006,
    imageKey: 'grain',
    supplyNote: 'Milled supply from Burdwan rice mills remains well-stocked.',
    externalSources: ['WB Rice Millers Data', 'Agmarknet'],
  },
  {
    id: 'gobindobhog-rice',
    name: 'Gobindobhog Rice',
    localName: 'Gobindobhog Chal',
    category: 'Grains & Rice',
    unit: 'kg',
    baseRetail: 118,
    baseWholesale: 102,
    baseFarm: 82,
    volatility: 0.024,
    seasonalityBias: 0.021,
    imageKey: 'grain',
    supplyNote: 'Festive household buying supports firm wholesale margins.',
    externalSources: ['Burdwan Grain Exchange', 'WB Agri Marketing Dept'],
  },
  {
    id: 'swarna-rice',
    name: 'Swarna Rice (Boiled)',
    localName: 'Swarna Chal',
    category: 'Grains & Rice',
    unit: 'kg',
    baseRetail: 42,
    baseWholesale: 36,
    baseFarm: 29,
    volatility: 0.015,
    seasonalityBias: -0.004,
    imageKey: 'grain',
    supplyNote: 'Broad procurement stock keeps daily rates stable across retail shops.',
    externalSources: ['Agmarknet', 'FCI Benchmark'],
  },
  {
    id: 'masoor-dal',
    name: 'Masoor Dal (Red Lentil)',
    localName: 'Musur Dal',
    category: 'Pulses',
    unit: 'kg',
    baseRetail: 94,
    baseWholesale: 82,
    baseFarm: 68,
    volatility: 0.025,
    seasonalityBias: 0.005,
    imageKey: 'grain',
    supplyNote: 'Balanced domestic stocks and Kolkata port imports cap upside.',
    externalSources: ['Agmarknet', 'Consumer Affairs Dept'],
  },
  {
    id: 'moong-dal',
    name: 'Moong Dal (Yellow)',
    localName: 'Mug Dal',
    category: 'Pulses',
    unit: 'kg',
    baseRetail: 116,
    baseWholesale: 101,
    baseFarm: 85,
    volatility: 0.028,
    seasonalityBias: 0.011,
    imageKey: 'grain',
    supplyNote: 'Steady institutional and retail demand pushes high-grade lots higher.',
    externalSources: ['Consumer Affairs Dept', 'Agmarknet'],
  },
  {
    id: 'garlic',
    name: 'Garlic (Desi)',
    localName: 'Rashun',
    category: 'Spices & Aromatics',
    unit: 'kg',
    baseRetail: 196,
    baseWholesale: 164,
    baseFarm: 132,
    volatility: 0.058,
    seasonalityBias: 0.028,
    imageKey: 'produce',
    supplyNote: 'Tighter arrivals from Madhya Pradesh sustain firm mandi bids.',
    externalSources: ['Agmarknet', 'Sealdah Terminal Log'],
  },
  {
    id: 'ginger',
    name: 'Ginger (Fresh)',
    localName: 'Ada',
    category: 'Spices & Aromatics',
    unit: 'kg',
    baseRetail: 138,
    baseWholesale: 110,
    baseFarm: 82,
    volatility: 0.062,
    seasonalityBias: -0.018,
    imageKey: 'produce',
    supplyNote: 'Fresh North Bengal hill lots moving through Siliguri ease wholesale pressure.',
    externalSources: ['Siliguri Regulated Feed', 'Agmarknet'],
  },
  {
    id: 'turmeric',
    name: 'Turmeric (Whole Dry)',
    localName: 'Holud',
    category: 'Spices & Aromatics',
    unit: 'kg',
    baseRetail: 168,
    baseWholesale: 142,
    baseFarm: 115,
    volatility: 0.032,
    seasonalityBias: 0.014,
    imageKey: 'grain',
    supplyNote: 'Moderate carry-forward stock keeps spice traders bidding steadily.',
    externalSources: ['Agmarknet', 'Spices Board Reference'],
  },
  {
    id: 'mustard-oil',
    name: 'Mustard Oil (Kachi Ghani)',
    localName: 'Sorsher Tel',
    category: 'Oilseeds & Oils',
    unit: 'litre',
    baseRetail: 158,
    baseWholesale: 142,
    baseFarm: 121,
    volatility: 0.027,
    seasonalityBias: 0.016,
    imageKey: 'grain',
    supplyNote: 'Firm oilseed crushing margins and winter cooking demand lift rates gently.',
    externalSources: ['Consumer Affairs Dept', 'WB Oil Millers'],
  },
  {
    id: 'mustard-seed',
    name: 'Mustard Seed (Yellow)',
    localName: 'Sorshe',
    category: 'Oilseeds & Oils',
    unit: 'kg',
    baseRetail: 82,
    baseWholesale: 69,
    baseFarm: 58,
    volatility: 0.031,
    seasonalityBias: 0.004,
    imageKey: 'grain',
    supplyNote: 'Ahead of new harvest arrivals, regional seed prices remain range-bound.',
    externalSources: ['Agmarknet', 'Burdwan Grain Exchange'],
  },
  {
    id: 'banana-singapuri',
    name: 'Banana (Singapuri)',
    localName: 'Kola',
    category: 'Fruits',
    unit: 'dozen',
    baseRetail: 54,
    baseWholesale: 40,
    baseFarm: 28,
    volatility: 0.035,
    seasonalityBias: -0.008,
    imageKey: 'produce',
    supplyNote: 'Consistent arrivals from Hooghly and Nadia keep retail prices predictable.',
    externalSources: ['WB Agri Marketing Dept', 'Baruipur Haat Report'],
  },
  {
    id: 'guava',
    name: 'Guava (Baruipur)',
    localName: 'Peyara',
    category: 'Fruits',
    unit: 'kg',
    baseRetail: 62,
    baseWholesale: 45,
    baseFarm: 32,
    volatility: 0.052,
    seasonalityBias: -0.021,
    imageKey: 'produce',
    supplyNote: 'Strong orchard harvest in South 24 Parganas increases morning supply.',
    externalSources: ['Baruipur Haat Report', 'WB Agri Marketing Dept'],
  },
  {
    id: 'apple-kinnaur',
    name: 'Apple (Kinnaur)',
    localName: 'Apel',
    category: 'Fruits',
    unit: 'kg',
    baseRetail: 165,
    baseWholesale: 138,
    baseFarm: 102,
    volatility: 0.04,
    seasonalityBias: 0.009,
    imageKey: 'produce',
    supplyNote: 'Cold-chain transit from Himachal keeps urban bazaar rates slightly firm.',
    externalSources: ['Sealdah Terminal Log', 'Agmarknet'],
  },
];

// Deterministic pseudo-random helper so every market+item has a stable, realistic curve
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount < 100 ? 0 : 0,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  })}`;
}

export function formatINRDecimal(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getImageForKey(key: CommoditySeed['imageKey']): string {
  if (key === 'potato') return '/src/assets/images/crop_potato_basket_1797688486153.jpg';
  if (key === 'grain') return '/src/assets/images/crop_grain_rice_1797688486091.jpg';
  return '/src/assets/images/crop_produce_crates_1797688485570.jpg';
}

export const HERO_MARKET_IMAGE = '/src/assets/images/hero_howrah_market_1797688485514.jpg';

export function buildMarketHistory(
  commodity: CommoditySeed,
  market: MarketArea,
  days = 14,
): PricePoint[] {
  const seed = hashSeed(`${market.id}:${commodity.id}`);
  const points: PricePoint[] = [];
  const today = new Date();
  const baseRetail = commodity.baseRetail * market.priceFactor;
  const baseWholesale = commodity.baseWholesale * market.priceFactor;
  const baseFarm = commodity.baseFarm * market.priceFactor;

  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const label = dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    const progress = (days - 1 - i) / Math.max(days - 1, 1); // 0 -> 1
    const drift = (progress - 1) * commodity.seasonalityBias * 1.4;
    const wave = (pseudoRandom(seed + i * 17) - 0.5) * commodity.volatility * 1.6;
    const factor = 1 + drift + wave;

    points.push({
      date: label,
      retail: Number((baseRetail * factor).toFixed(1)),
      wholesale: Number((baseWholesale * (factor - 0.005)).toFixed(1)),
      farm: Number((baseFarm * (factor - 0.01)).toFixed(1)),
    });
  }

  return points;
}

export function buildMarketViews(
  market: MarketArea,
  allReports: PriceReport[],
): ComputedCommodityMarketView[] {
  return COMMODITIES.map((commodity) => {
    const history = buildMarketHistory(commodity, market, 14);
    const latest = history[history.length - 1];
    const prevDay = history[history.length - 2] ?? latest;
    const weekAgo = history[Math.max(0, history.length - 8)] ?? history[0];

    const matchingReports = allReports.filter(
      (r) => r.commodityId === commodity.id && r.marketArea === market.name,
    );
    const farmerReports = matchingReports.filter((r) => r.role === 'farmer');
    const consumerReports = matchingReports.filter((r) => r.role === 'consumer');

    const avgFarmerCrowd = farmerReports.length
      ? Number(
          (
            farmerReports.reduce((acc, r) => acc + r.pricePerUnit, 0) /
            farmerReports.length
          ).toFixed(1),
        )
      : null;

    const avgConsumerCrowd = consumerReports.length
      ? Number(
          (
            consumerReports.reduce((acc, r) => acc + r.pricePerUnit, 0) /
            consumerReports.length
          ).toFixed(1),
        )
      : null;

    // Blend consumer crowd reports gently into effective live retail price when available
    const effectiveRetailPrice =
      avgConsumerCrowd !== null
        ? Number((latest.retail * 0.65 + avgConsumerCrowd * 0.35).toFixed(1))
        : latest.retail;

    const effectiveFarmPrice =
      avgFarmerCrowd !== null
        ? Number((latest.farm * 0.6 + avgFarmerCrowd * 0.4).toFixed(1))
        : latest.farm;

    const change7dPct = weekAgo.retail
      ? Number((((effectiveRetailPrice - weekAgo.retail) / weekAgo.retail) * 100).toFixed(1))
      : 0;
    const change1dPct = prevDay.retail
      ? Number((((effectiveRetailPrice - prevDay.retail) / prevDay.retail) * 100).toFixed(1))
      : 0;

    let trend: TrendDirection = 'stable';
    if (change7dPct > 1.5) trend = 'up';
    else if (change7dPct < -1.5) trend = 'down';

    const spreadPct =
      effectiveFarmPrice > 0
        ? Math.round(((effectiveRetailPrice - effectiveFarmPrice) / effectiveFarmPrice) * 100)
        : 0;

    const updatedOffsetMins = (hashSeed(`${market.id}:${commodity.id}:t`) % 42) + 4;

    return {
      commodity,
      retailPrice: latest.retail,
      wholesalePrice: latest.wholesale,
      farmGatePrice: effectiveFarmPrice,
      effectiveRetailPrice,
      change7dPct,
      change1dPct,
      trend,
      farmToRetailSpreadPct: spreadPct,
      crowdReportCount: matchingReports.length,
      avgFarmerCrowd,
      avgConsumerCrowd,
      history,
      lastUpdatedLabel:
        matchingReports.length > 0 ? 'Updated with crowd reports' : `${updatedOffsetMins}m ago`,
    };
  });
}

// Initial public reference observations (non-PII) illustrating farmer/consumer spreads
export const REFERENCE_MARKET_NOTES: Array<{
  id: string;
  commodityId: string;
  commodityName: string;
  category: CommodityCategory;
  marketArea: string;
  role: 'farmer' | 'consumer';
  transactionType: 'sold' | 'bought';
  pricePerUnit: number;
  unit: 'kg' | 'quintal' | 'dozen' | 'litre';
  quantity: number;
  qualityGrade: 'grade_a' | 'standard' | 'bulk';
  notes: string;
  sourceLabel: string;
}> = [
  {
    id: 'ref-hd-1',
    commodityId: 'potato-jyoti',
    commodityName: 'Potato (Jyoti)',
    category: 'Vegetables',
    marketArea: 'Howrah Dakshin',
    role: 'farmer',
    transactionType: 'sold',
    pricePerUnit: 16,
    unit: 'kg',
    quantity: 1200,
    qualityGrade: 'bulk',
    notes: 'Sold fresh cold-storage sacks from Singur belt at dawn auction.',
    sourceLabel: 'Baseline benchmark',
  },
  {
    id: 'ref-hd-2',
    commodityId: 'potato-jyoti',
    commodityName: 'Potato (Jyoti)',
    category: 'Vegetables',
    marketArea: 'Howrah Dakshin',
    role: 'consumer',
    transactionType: 'bought',
    pricePerUnit: 29,
    unit: 'kg',
    quantity: 5,
    qualityGrade: 'standard',
    notes: 'Morning stall rate near Howrah Dakshin main gate.',
    sourceLabel: 'Baseline benchmark',
  },
  {
    id: 'ref-hd-3',
    commodityId: 'onion-red',
    commodityName: 'Onion (Nasik Red)',
    category: 'Vegetables',
    marketArea: 'Howrah Dakshin',
    role: 'consumer',
    transactionType: 'bought',
    pricePerUnit: 48,
    unit: 'kg',
    quantity: 3,
    qualityGrade: 'grade_a',
    notes: 'Dry medium bulbs priced ₹2 higher than last Tuesday.',
    sourceLabel: 'Baseline benchmark',
  },
  {
    id: 'ref-hd-4',
    commodityId: 'tomato-hybrid',
    commodityName: 'Tomato (Hybrid)',
    category: 'Vegetables',
    marketArea: 'Howrah Dakshin',
    role: 'farmer',
    transactionType: 'sold',
    pricePerUnit: 18,
    unit: 'kg',
    quantity: 450,
    qualityGrade: 'standard',
    notes: 'Crate price eased due to strong local winter harvest arrivals.',
    sourceLabel: 'Baseline benchmark',
  },
  {
    id: 'ref-sk-1',
    commodityId: 'onion-red',
    commodityName: 'Onion (Nasik Red)',
    category: 'Vegetables',
    marketArea: 'Sealdah Koley',
    role: 'farmer',
    transactionType: 'sold',
    pricePerUnit: 33,
    unit: 'kg',
    quantity: 2000,
    qualityGrade: 'bulk',
    notes: 'Wholesale unloading rate after rail freight adjustment.',
    sourceLabel: 'Baseline benchmark',
  },
  {
    id: 'ref-bs-1',
    commodityId: 'miniket-rice',
    commodityName: 'Miniket Rice',
    category: 'Grains & Rice',
    marketArea: 'Burdwan Sadar',
    role: 'farmer',
    transactionType: 'sold',
    pricePerUnit: 39,
    unit: 'kg',
    quantity: 3000,
    qualityGrade: 'grade_a',
    notes: 'Mill-gate lot sold directly to wholesale buyer.',
    sourceLabel: 'Baseline benchmark',
  },
];
