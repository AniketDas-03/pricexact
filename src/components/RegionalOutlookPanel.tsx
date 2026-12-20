import { useMemo, useState } from 'react';
import { ArrowRight, Loader2, ScanSearch } from 'lucide-react';
import { CATEGORY_LIST, formatINRDecimal, MARKET_AREAS } from '../data/markets';
import {
  CommodityCategory,
  ComputedCommodityMarketView,
  MarketArea,
  RegionalForecastResponse,
  TrendDirection,
} from '../types/market';
import { PriceTrendIndicator } from './PriceTrendBadge';

interface RegionalOutlookPanelProps {
  selectedMarket: MarketArea;
  onSelectMarket: (marketId: string) => void;
  marketViews: ComputedCommodityMarketView[];
  onInspectCommodity: (commodityId: string) => void;
}

export function RegionalOutlookPanel({
  selectedMarket,
  onSelectMarket,
  marketViews,
  onInspectCommodity,
}: RegionalOutlookPanelProps) {
  const [categoryScope, setCategoryScope] = useState<CommodityCategory | 'Top Staples'>('Top Staples');
  const [horizonDays, setHorizonDays] = useState<7 | 14 | 30>(7);
  const [includeExternalFeed, setIncludeExternalFeed] = useState(true);
  const [directionFilter, setDirectionFilter] = useState<TrendDirection | 'all'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedWarning, setFeedWarning] = useState('');
  const [outlook, setOutlook] = useState<RegionalForecastResponse | null>(null);
  const [sources, setSources] = useState<Array<{ url: string; title: string }>>([]);

  const scopedViews = useMemo(() => {
    if (categoryScope === 'Top Staples') {
      return marketViews.slice(0, 10);
    }
    return marketViews.filter((v) => v.commodity.category === categoryScope).slice(0, 10);
  }, [marketViews, categoryScope]);

  const handleRunScan = async () => {
    setError('');
    setFeedWarning('');
    setLoading(true);
    setSources([]);

    try {
      let externalBrief = '';
      if (includeExternalFeed) {
        const feedResp = await fetch('/api/external-feeds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            marketArea: selectedMarket.name,
            commodityName: categoryScope === 'Top Staples' ? '' : categoryScope,
            state: selectedMarket.state,
          }),
        });
        if (feedResp.ok) {
          const feedJson = await feedResp.json();
          externalBrief = feedJson.brief || '';
          if (Array.isArray(feedJson.sources)) setSources(feedJson.sources);
        } else {
          setFeedWarning('External web feed could not be fetched; forecast uses historical & crowd data.');
        }
      }

      const resp = await fetch('/api/predict-region', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketArea: selectedMarket.name,
          district: selectedMarket.district,
          horizonDays,
          externalBrief,
          items: scopedViews.map((v) => ({
            commodityId: v.commodity.id,
            commodityName: v.commodity.name,
            category: v.commodity.category,
            unit: v.commodity.unit,
            currentPrice: v.effectiveRetailPrice,
            wholesalePrice: v.wholesalePrice,
            farmGatePrice: v.farmGatePrice,
            change7dPct: v.change7dPct,
            crowdCount: v.crowdReportCount,
            avgFarmerCrowd: v.avgFarmerCrowd,
            avgConsumerCrowd: v.avgConsumerCrowd,
          })),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not generate regional market outlook.');
      }
      setOutlook(data as RegionalForecastResponse);
      setDirectionFilter('all');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regional scan failed.');
    } finally {
      setLoading(false);
    }
  };

  const rows = useMemo(() => {
    if (!outlook) return [];
    return outlook.forecasts
      .map((f) => {
        const view = marketViews.find((v) => v.commodity.id === f.commodityId);
        return view ? { forecast: f, view } : null;
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .filter((entry) => directionFilter === 'all' || entry.forecast.direction === directionFilter)
      .sort((a, b) => Math.abs(b.forecast.expectedChangePct) - Math.abs(a.forecast.expectedChangePct));
  }, [outlook, marketViews, directionFilter]);

  const counts = useMemo(() => {
    const list = outlook?.forecasts ?? [];
    return {
      up: list.filter((f) => f.direction === 'up').length,
      down: list.filter((f) => f.direction === 'down').length,
      stable: list.filter((f) => f.direction === 'stable').length,
    };
  }, [outlook]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#DCE1D9] rounded-xl p-6 sm:p-8">
        <div className="max-w-2xl">
          <div className="text-xs text-[#526158]">
            Multi-item scan · Up / Down / Stable classification
          </div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111C16] mt-1.5">
            Regional Outlook for {selectedMarket.name}
          </h2>
          <p className="text-sm text-[#526158] mt-1.5 leading-relaxed">
            Scan multiple commodities together to see which prices in {selectedMarket.name} are expected to rise, fall, or hold steady over your chosen timeframe.
          </p>
        </div>

        <div className="mt-6 pt-6 border-t border-[#DCE1D9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="reg-market" className="block text-xs font-medium text-[#526158] mb-1.5">
              Target market
            </label>
            <select
              id="reg-market"
              value={selectedMarket.id}
              onChange={(e) => {
                onSelectMarket(e.target.value);
                setOutlook(null);
              }}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
            >
              {MARKET_AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reg-cat" className="block text-xs font-medium text-[#526158] mb-1.5">
              Commodity basket
            </label>
            <select
              id="reg-cat"
              value={categoryScope}
              onChange={(e) => {
                setCategoryScope(e.target.value as CommodityCategory | 'Top Staples');
                setOutlook(null);
              }}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
            >
              <option value="Top Staples">Top 10 Staples</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#526158] mb-1.5">
              Forecast window
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFF2EC] rounded-lg h-10">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setHorizonDays(days)}
                  className={`text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    horizonDays === days
                      ? 'bg-white text-[#111C16] shadow-xs'
                      : 'text-[#526158] hover:text-[#111C16]'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunScan}
            disabled={loading || scopedViews.length === 0}
            className="h-10 inline-flex items-center justify-center gap-2 px-5 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] disabled:opacity-65 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <ScanSearch className="w-4 h-4" />
                Scan {scopedViews.length} Items
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#526158]">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeExternalFeed}
              onChange={(e) => setIncludeExternalFeed(e.target.checked)}
              className="rounded border-[#DCE1D9] text-[#1B6B46] focus:ring-[#1B6B46]"
            />
            <span>Enrich regional scan with live external mandi news</span>
          </label>
          <span>
            {scopedViews.reduce((s, v) => s + v.crowdReportCount, 0)} linked crowd reports in basket
          </span>
        </div>

        {feedWarning && (
          <div className="mt-3 p-3 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg">
            {feedWarning}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3.5 text-sm text-[#B93815] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
            {error}
          </div>
        )}
      </section>

      {outlook && (
        <section className="bg-white border border-[#DCE1D9] rounded-xl overflow-hidden">
          <div className="p-6 border-b border-[#DCE1D9] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="text-xs text-[#526158]">
                  {outlook.marketArea} · {outlook.horizonDays}-day regional outlook
                </div>
                <p className="text-sm text-[#111C16] mt-1.5 leading-relaxed">
                  {outlook.marketSummary}
                </p>
              </div>
              <div className="flex items-center gap-4 font-mono text-sm font-semibold tabular-nums shrink-0">
                <span className="text-[#B93815]">{counts.up} up</span>
                <span className="text-[#157347]">{counts.down} down</span>
                <span className="text-[#475569]">{counts.stable} stable</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 bg-[#EFF2EC] rounded-lg">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'up', label: 'Expected Up' },
                    { id: 'down', label: 'Expected Down' },
                    { id: 'stable', label: 'Stable' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDirectionFilter(t.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      directionFilter === t.id
                        ? 'bg-white text-[#111C16] shadow-xs'
                        : 'text-[#526158] hover:text-[#111C16]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#718077]">
                Click any item to open its full chart and save forecast
              </span>
            </div>
          </div>

          <div className="overflow-x-auto px-scroll">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-[#F6F7F4] border-b border-[#DCE1D9] text-xs font-medium text-[#526158]">
                  <th className="py-3 px-5">Commodity</th>
                  <th className="py-3 px-4 text-right">Current Retail</th>
                  <th className="py-3 px-4">Outlook ({outlook.horizonDays}d)</th>
                  <th className="py-3 px-4 text-right">Projected Range</th>
                  <th className="py-3 px-4">Confidence</th>
                  <th className="py-3 px-4">Primary Driver</th>
                  <th className="py-3 px-5 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1D9] text-sm">
                {rows.map(({ forecast, view }) => (
                  <tr
                    key={forecast.commodityId}
                    onClick={() => onInspectCommodity(forecast.commodityId)}
                    className="group hover:bg-[#F6F7F4]/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="font-medium text-[#111C16] group-hover:text-[#1B6B46]">
                        {view.commodity.name}
                      </div>
                      <div className="text-xs text-[#718077]">{view.commodity.category}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#111C16] tabular-nums">
                      {formatINRDecimal(view.effectiveRetailPrice)}
                    </td>
                    <td className="py-3 px-4">
                      <PriceTrendIndicator
                        direction={forecast.direction}
                        changePct={forecast.expectedChangePct}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#111C16] tabular-nums">
                      {formatINRDecimal(forecast.predictedMin)}–{formatINRDecimal(forecast.predictedMax)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526158] capitalize">
                      {forecast.confidence}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526158] max-w-[260px]">
                      {forecast.driver}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <ArrowRight className="w-4 h-4 inline text-[#9AA69C] group-hover:text-[#1B6B46]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {sources.length > 0 && (
            <div className="px-6 py-4 bg-[#F6F7F4] border-t border-[#DCE1D9] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              <span className="font-medium text-[#526158]">External sources cited:</span>
              {sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#1B6B46] hover:underline truncate max-w-[240px]"
                >
                  {s.title}
                </a>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
