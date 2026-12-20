import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, ChevronRight, LineChart as ChartIcon, MapPin, Search, X } from 'lucide-react';
import {
  CATEGORY_LIST,
  formatINRDecimal,
  HERO_MARKET_IMAGE,
  MARKET_AREAS,
} from '../data/markets';
import { useI18n } from '../lib/i18n';
import {
  CommodityCategory,
  ComputedCommodityMarketView,
  MarketArea,
  TrendDirection,
} from '../types/market';
import { PriceTrendIndicator } from './PriceTrendBadge';

interface PricesDashboardProps {
  selectedMarket: MarketArea;
  onSelectMarket: (marketId: string) => void;
  views: ComputedCommodityMarketView[];
  totalCrowdReportsForMarket: number;
  onOpenCommodity: (view: ComputedCommodityMarketView) => void;
  onQuickPredict: (commodityId: string) => void;
  onOpenReportModal: (commodityId?: string) => void;
}

type SortKey = 'name' | 'retail_desc' | 'retail_asc' | 'move_desc' | 'spread_desc';

export function PricesDashboard({
  selectedMarket,
  onSelectMarket,
  views,
  totalCrowdReportsForMarket,
  onOpenCommodity,
  onQuickPredict,
  onOpenReportModal,
}: PricesDashboardProps) {
  const { t, tCategory } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CommodityCategory | 'All'>('All');
  const [trendFilter, setTrendFilter] = useState<TrendDirection | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');

  const risingCount = useMemo(() => views.filter((v) => v.trend === 'up').length, [views]);
  const fallingCount = useMemo(() => views.filter((v) => v.trend === 'down').length, [views]);
  const stableCount = useMemo(() => views.filter((v) => v.trend === 'stable').length, [views]);

  const avgSpread = useMemo(() => {
    if (!views.length) return 0;
    return Math.round(
      views.reduce((sum, v) => sum + v.farmToRetailSpreadPct, 0) / views.length,
    );
  }, [views]);

  const filteredViews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = views.filter((v) => {
      if (selectedCategory !== 'All' && v.commodity.category !== selectedCategory) return false;
      if (trendFilter !== 'all' && v.trend !== trendFilter) return false;
      if (!q) return true;
      return (
        v.commodity.name.toLowerCase().includes(q) ||
        v.commodity.localName.toLowerCase().includes(q) ||
        v.commodity.category.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortKey) {
        case 'retail_desc':
          return b.effectiveRetailPrice - a.effectiveRetailPrice;
        case 'retail_asc':
          return a.effectiveRetailPrice - b.effectiveRetailPrice;
        case 'move_desc':
          return Math.abs(b.change7dPct) - Math.abs(a.change7dPct);
        case 'spread_desc':
          return b.farmToRetailSpreadPct - a.farmToRetailSpreadPct;
        default:
          return a.commodity.name.localeCompare(b.commodity.name);
      }
    });
    return sorted;
  }, [views, searchQuery, selectedCategory, trendFilter, sortKey]);

  const comparisonData = useMemo(() => {
    return views.slice(0, 6).map((v) => ({
      name: v.commodity.name.replace(/\s*\([^)]*\)/g, ''),
      farm: Number(v.farmGatePrice.toFixed(1)),
      wholesale: Number(v.wholesalePrice.toFixed(1)),
      retail: Number(v.effectiveRetailPrice.toFixed(1)),
    }));
  }, [views]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setTrendFilter('all');
    setSortKey('name');
  };

  return (
    <div className="space-y-8">
      {/* Market Overview Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-0 bg-white border border-[#DCE1D9] rounded-xl overflow-hidden">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#526158]">
              <span>{selectedMarket.district}, {selectedMarket.state}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedMarket.marketType}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedMarket.coordinatesLabel}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111C16] mt-3 max-w-xl [text-wrap:balance]">
              {selectedMarket.name} {t('marketPricesSuffix')}
            </h1>

            <p className="text-sm sm:text-[15px] text-[#526158] mt-3 leading-relaxed max-w-xl">
              {selectedMarket.arrivalNote}. {t('heroSubtitle')}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#DCE1D9] flex flex-wrap items-end gap-4">
            <div className="min-w-[220px] flex-1 max-w-xs">
              <label htmlFor="market-selector" className="block text-xs font-medium text-[#526158] mb-1.5">
                {t('switchMarket')}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#526158] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="market-selector"
                  value={selectedMarket.id}
                  onChange={(e) => onSelectMarket(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 text-sm font-medium bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46] cursor-pointer"
                >
                  {MARKET_AREAS.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name} ({area.district})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onQuickPredict('potato-jyoti')}
              className="h-10 inline-flex items-center gap-2 px-4 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChartIcon className="w-4 h-4" />
              {t('runForecast')}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#111C16]">
          <img
            src={HERO_MARKET_IMAGE}
            alt="Morning wholesale agricultural produce stalls in West Bengal"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111C16]/80 via-[#111C16]/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <div className="text-xs text-white/80">{selectedMarket.name}</div>
            <div className="text-sm font-medium mt-1 leading-snug">
              {selectedMarket.keyCommodities.join(' · ')}
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column summary strip */}
      <section
        aria-label="Market snapshot metrics"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE1D9] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#DCE1D9]"
      >
        <div className="p-5">
          <div className="text-xs text-[#526158]">{t('trackedCommodities')}</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-[#111C16] tabular-nums">
            {views.length}
          </div>
          <div className="text-xs text-[#718077] mt-1">{t('acrossCategories')}</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#526158]">{t('weeklyDirection')}</div>
          <div className="mt-1.5 flex items-baseline gap-3 font-mono text-lg font-semibold tabular-nums">
            <span className="text-[#B93815]">{risingCount} ↑</span>
            <span className="text-[#157347]">{fallingCount} ↓</span>
            <span className="text-[#475569]">{stableCount} →</span>
          </div>
          <div className="text-xs text-[#718077] mt-1">{t('weeklyMovement')}</div>
        </div>
        <div className="p-5 border-r-0">
          <div className="text-xs text-[#526158]">{t('avgGap')}</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-[#111C16] tabular-nums">
            {avgSpread}%
          </div>
          <div className="text-xs text-[#718077] mt-1">{t('transportMargin')}</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#526158]">{t('crowdReportsLinked')}</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-[#111C16] tabular-nums">
            {totalCrowdReportsForMarket}
          </div>
          <button
            type="button"
            onClick={() => onOpenReportModal()}
            className="text-xs font-medium text-[#1B6B46] hover:underline mt-1 cursor-pointer"
          >
            {t('contributeRate')}
          </button>
        </div>
      </section>

      {/* Main Price Directory */}
      <section className="bg-white border border-[#DCE1D9] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DCE1D9] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#718077] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                aria-label="Search agricultural commodities"
                className="w-full h-10 pl-9 pr-9 text-sm bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] placeholder:text-[#718077] focus:outline-none focus:border-[#1B6B46] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#718077] hover:text-[#111C16] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center p-1 bg-[#EFF2EC] rounded-lg">
                {(
                  [
                    { id: 'all', label: t('filterAll') },
                    { id: 'up', label: t('trendRising') },
                    { id: 'down', label: t('trendFalling') },
                    { id: 'stable', label: t('trendStable') },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTrendFilter(item.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      trendFilter === item.id
                        ? 'bg-white text-[#111C16] shadow-xs'
                        : 'text-[#526158] hover:text-[#111C16]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#526158] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  aria-label="Sort commodities"
                  className="h-9 pl-8 pr-3 text-xs font-medium bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46] cursor-pointer"
                >
                  <option value="name">Sort: A–Z</option>
                  <option value="retail_desc">Highest Retail Price</option>
                  <option value="retail_asc">Lowest Retail Price</option>
                  <option value="move_desc">Biggest 7-Day Move</option>
                  <option value="spread_desc">Largest Farm-Retail Gap</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 px-scroll">
            {(['All', ...CATEGORY_LIST] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111C16] text-white border-[#111C16]'
                      : 'bg-white text-[#526158] border-[#DCE1D9] hover:border-[#AEB8A9] hover:text-[#111C16]'
                  }`}
                >
                  {tCategory(cat)}
                </button>
              );
            })}
          </div>
        </div>

        {filteredViews.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#111C16]">
              {t('noMatchingItems')}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-4 py-2 text-xs font-medium text-[#111C16] bg-[#EFF2EC] hover:bg-[#DCE1D9] rounded-lg transition-colors cursor-pointer"
            >
              {t('resetFilters')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto px-scroll">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#DCE1D9] bg-[#F6F7F4] text-xs font-medium text-[#526158]">
                  <th className="py-3 px-5">{t('colCommodity')}</th>
                  <th className="py-3 px-4 text-right">{t('colRetail')}</th>
                  <th className="py-3 px-4 text-right">{t('colWholesale')}</th>
                  <th className="py-3 px-4 text-right">{t('colFarmGate')}</th>
                  <th className="py-3 px-4">{t('colTrend')}</th>
                  <th className="py-3 px-4 text-right">{t('colGap')}</th>
                  <th className="py-3 px-4 text-right">{t('colReports')}</th>
                  <th className="py-3 px-5 text-right">{t('colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1D9] text-sm">
                {filteredViews.map((row) => (
                  <tr
                    key={row.commodity.id}
                    onClick={() => onOpenCommodity(row)}
                    className="group hover:bg-[#F6F7F4]/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="font-medium text-[#111C16] group-hover:text-[#1B6B46] transition-colors">
                        {row.commodity.name}
                      </div>
                      <div className="text-xs text-[#718077]">
                        {row.commodity.localName} · {tCategory(row.commodity.category)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#111C16] tabular-nums">
                      {formatINRDecimal(row.effectiveRetailPrice)}
                      <span className="text-[11px] font-sans font-normal text-[#718077] ml-0.5">
                        /{row.commodity.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#526158] tabular-nums">
                      {formatINRDecimal(row.wholesalePrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#526158] tabular-nums">
                      {formatINRDecimal(row.farmGatePrice)}
                    </td>
                    <td className="py-3 px-4">
                      <PriceTrendIndicator direction={row.trend} changePct={row.change7dPct} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#526158] tabular-nums">
                      {row.farmToRetailSpreadPct}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#526158] tabular-nums">
                      {row.crowdReportCount > 0 ? row.crowdReportCount : '—'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickPredict(row.commodity.id);
                          }}
                          className="text-xs font-medium text-[#1B6B46] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          {t('actionForecast')}
                        </button>
                        <ChevronRight className="w-4 h-4 text-[#9AA69C] group-hover:text-[#1B6B46] transition-colors" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-5 py-3 bg-[#F6F7F4] border-t border-[#DCE1D9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#526158]">
          <span>
            {filteredViews.length} / {views.length} · {selectedMarket.name}
          </span>
          <span>{t('viewingFree')}</span>
        </div>
      </section>

      {/* Farm-to-Retail Spread Comparison Chart */}
      <section className="bg-white border border-[#DCE1D9] rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#111C16]">
              {t('spreadChartTitle')} — {selectedMarket.name}
            </h2>
            <p className="text-xs text-[#526158] mt-1">
              {t('spreadChartSubtitle')}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#526158]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
              {t('colFarmGate')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#64748B]" />
              {t('colWholesale')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1B6B46]" />
              {t('colRetail')}
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE1D9" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: '#526158' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#526158' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `₹${val}`}
              />
              <Tooltip
                cursor={{ fill: '#F6F7F4' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DCE1D9',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val: unknown, name: unknown) => [
                  `₹${Number(val).toFixed(2)}`,
                  name === 'farm' ? t('colFarmGate') : name === 'wholesale' ? t('colWholesale') : t('colRetail'),
                ]}
              />
              <Bar dataKey="farm" fill="#D97706" radius={[3, 3, 0, 0]} maxBarSize={24} />
              <Bar dataKey="wholesale" fill="#64748B" radius={[3, 3, 0, 0]} maxBarSize={24} />
              <Bar dataKey="retail" fill="#1B6B46" radius={[3, 3, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
