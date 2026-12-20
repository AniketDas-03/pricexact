import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Bookmark, Loader2, Trash2, TrendingUp } from 'lucide-react';
import {
  COMMODITIES,
  formatINRDecimal,
  MARKET_AREAS,
} from '../data/markets';
import {
  ComputedCommodityMarketView,
  MarketArea,
  PredictionResult,
  PriceReport,
  SavedPredictionDoc,
} from '../types/market';
import { useI18n } from '../lib/i18n';
import { PublicAccount } from '../lib/registration';
import { PriceTrendIndicator } from './PriceTrendBadge';
import { RegionalOutlookPanel } from './RegionalOutlookPanel';

interface PredictionsViewProps {
  selectedMarket: MarketArea;
  onSelectMarket: (marketId: string) => void;
  selectedCommodityId: string;
  onSelectCommodityId: (commodityId: string) => void;
  marketViews: ComputedCommodityMarketView[];
  allReports: PriceReport[];
  account: PublicAccount | null;
  savedPredictions: SavedPredictionDoc[];
  onOpenRegistration: () => void;
  onSavePrediction: (payload: {
    commodityId: string;
    commodityName: string;
    marketArea: string;
    horizonDays: number;
    result: PredictionResult;
    currentPrice: number;
  }) => Promise<void>;
  onDeletePrediction: (id: string) => Promise<void>;
}

export function PredictionsView({
  selectedMarket,
  onSelectMarket,
  selectedCommodityId,
  onSelectCommodityId,
  marketViews,
  allReports,
  account,
  savedPredictions,
  onOpenRegistration,
  onSavePrediction,
  onDeletePrediction,
}: PredictionsViewProps) {
  const { t } = useI18n();
  const [viewMode, setViewMode] = useState<'single' | 'regional'>('single');
  const [showWholesaleLine, setShowWholesaleLine] = useState(true);
  const [horizonDays, setHorizonDays] = useState<7 | 14 | 30>(7);
  const [includeExternalFeed, setIncludeExternalFeed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');
  const [feedWarning, setFeedWarning] = useState('');
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [externalSourcesUsed, setExternalSourcesUsed] = useState<Array<{ url: string; title: string }>>([]);

  const activeView = useMemo(
    () =>
      marketViews.find((v) => v.commodity.id === selectedCommodityId) || marketViews[0],
    [marketViews, selectedCommodityId],
  );

  const relevantCrowdReports = useMemo(
    () =>
      allReports.filter(
        (r) =>
          r.commodityId === activeView.commodity.id && r.marketArea === selectedMarket.name,
      ),
    [allReports, activeView.commodity.id, selectedMarket.name],
  );

  const signalMetrics = useMemo(() => {
    const hist = activeView.history;
    const firstRetail = hist[0]?.retail ?? activeView.effectiveRetailPrice;
    const lastRetail = hist[hist.length - 1]?.retail ?? activeView.effectiveRetailPrice;
    const slope14dPct =
      firstRetail > 0 ? Number((((lastRetail - firstRetail) / firstRetail) * 100).toFixed(1)) : 0;
    const prices = hist.map((h) => h.retail);
    const low14d = prices.length ? Math.min(...prices) : activeView.effectiveRetailPrice;
    const high14d = prices.length ? Math.max(...prices) : activeView.effectiveRetailPrice;
    const farmerEntries = relevantCrowdReports.filter((r) => r.role === 'farmer');
    const consumerEntries = relevantCrowdReports.filter((r) => r.role === 'consumer');
    const avgFarmer = farmerEntries.length
      ? farmerEntries.reduce((s, r) => s + r.pricePerUnit, 0) / farmerEntries.length
      : null;
    const avgConsumer = consumerEntries.length
      ? consumerEntries.reduce((s, r) => s + r.pricePerUnit, 0) / consumerEntries.length
      : null;
    return {
      slope14dPct,
      low14d,
      high14d,
      farmerCount: farmerEntries.length,
      consumerCount: consumerEntries.length,
      avgFarmer,
      avgConsumer,
    };
  }, [activeView.history, activeView.effectiveRetailPrice, relevantCrowdReports]);

  const handleRunForecast = async () => {
    setError('');
    setFeedWarning('');
    setSavedNotice(false);
    setLoading(true);
    setExternalSourcesUsed([]);

    try {
      let externalBrief = '';
      if (includeExternalFeed) {
        const feedResp = await fetch('/api/external-feeds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            marketArea: selectedMarket.name,
            commodityName: activeView.commodity.name,
            state: selectedMarket.state,
          }),
        });
        if (feedResp.ok) {
          const feedJson = await feedResp.json();
          externalBrief = feedJson.brief || '';
          if (Array.isArray(feedJson.sources)) {
            setExternalSourcesUsed(feedJson.sources);
          }
        } else {
          setFeedWarning('External web feed could not be fetched; forecast uses historical & crowd data.');
        }
      }

      const predResp = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodityId: activeView.commodity.id,
          commodityName: activeView.commodity.name,
          category: activeView.commodity.category,
          marketArea: selectedMarket.name,
          district: selectedMarket.district,
          unit: activeView.commodity.unit,
          currentPrice: activeView.effectiveRetailPrice,
          wholesalePrice: activeView.wholesalePrice,
          farmGatePrice: activeView.farmGatePrice,
          horizonDays,
          history: activeView.history,
          crowdReports: relevantCrowdReports.map((r) => ({
            role: r.role,
            transactionType: r.transactionType,
            pricePerUnit: r.pricePerUnit,
            quantity: r.quantity,
            qualityGrade: r.qualityGrade,
            notes: r.notes,
          })),
          externalBrief,
        }),
      });

      const data = await predResp.json();
      if (!predResp.ok) {
        throw new Error(data?.error || 'Could not generate price forecast.');
      }
      setResult(data as PredictionResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Forecast request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    if (!account) {
      onOpenRegistration();
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSavePrediction({
        commodityId: activeView.commodity.id,
        commodityName: activeView.commodity.name,
        marketArea: selectedMarket.name,
        horizonDays,
        result,
        currentPrice: activeView.effectiveRetailPrice,
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save forecast.');
    } finally {
      setSaving(false);
    }
  };

  const chartData = useMemo(() => {
    const historyPts = activeView.history.map((pt) => ({
      label: pt.date,
      historical: pt.retail,
      forecast: null as number | null,
      range: null as [number, number] | null,
    }));

    if (!result || !Array.isArray(result.dailyProjection)) {
      return historyPts;
    }

    const lastHist = historyPts[historyPts.length - 1];
    const forecastPts = result.dailyProjection.map((fp) => ({
      label: fp.label || `Day +${fp.dayOffset}`,
      historical: null as number | null,
      forecast: fp.expected,
      range: [fp.low, fp.high] as [number, number],
    }));

    // Stitch line cleanly from last actual point
    if (lastHist && forecastPts.length > 0) {
      return [
        ...historyPts.slice(0, -1),
        {
          ...lastHist,
          forecast: lastHist.historical,
          range: [lastHist.historical, lastHist.historical] as [number, number],
        },
        ...forecastPts,
      ];
    }

    return [...historyPts, ...forecastPts];
  }, [activeView.history, result]);

  const splitLabel = activeView.history[activeView.history.length - 1]?.date;

  return (
    <div className="space-y-8">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-[#EFF2EC] border border-[#DCE1D9] rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'single'
                ? 'bg-white text-[#111C16] shadow-xs'
                : 'text-[#526158] hover:text-[#111C16]'
            }`}
          >
            {t('predSingleTab')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('regional')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'regional'
                ? 'bg-white text-[#111C16] shadow-xs'
                : 'text-[#526158] hover:text-[#111C16]'
            }`}
          >
            {t('predRegionalTab')}
          </button>
        </div>
        <div className="text-xs text-[#526158]">
          Active target: <span className="font-medium text-[#111C16]">{selectedMarket.name}</span>
        </div>
      </div>

      {viewMode === 'regional' ? (
        <RegionalOutlookPanel
          selectedMarket={selectedMarket}
          onSelectMarket={onSelectMarket}
          marketViews={marketViews}
          onInspectCommodity={(commodityId) => {
            onSelectCommodityId(commodityId);
            setResult(null);
            setViewMode('single');
          }}
        />
      ) : (
        <>
      {/* Header & Controls */}
      <section className="bg-white border border-[#DCE1D9] rounded-xl p-6 sm:p-8">
        <div className="max-w-2xl">
          <div className="text-xs text-[#526158]">
            Historical trends · Farmer &amp; consumer logs · Live market feeds
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111C16] mt-2 [text-wrap:balance]">
            {t('predTitle')}
          </h1>
          <p className="text-sm text-[#526158] mt-2 leading-relaxed">
            {t('predSubtitle')}
          </p>
        </div>

        <div className="mt-6 pt-6 border-t border-[#DCE1D9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="pred-market" className="block text-xs font-medium text-[#526158] mb-1.5">
              Market area
            </label>
            <select
              id="pred-market"
              value={selectedMarket.id}
              onChange={(e) => {
                onSelectMarket(e.target.value);
                setResult(null);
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
            <label htmlFor="pred-item" className="block text-xs font-medium text-[#526158] mb-1.5">
              Commodity
            </label>
            <select
              id="pred-item"
              value={activeView.commodity.id}
              onChange={(e) => {
                onSelectCommodityId(e.target.value);
                setResult(null);
              }}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
            >
              {COMMODITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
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
            onClick={handleRunForecast}
            disabled={loading}
            className="h-10 inline-flex items-center justify-center gap-2 px-5 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] disabled:opacity-65 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('analyzing')}
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4" />
                {t('generateForecast')}
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#526158]">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeExternalFeed}
              onChange={(e) => setIncludeExternalFeed(e.target.checked)}
              className="rounded border-[#DCE1D9] text-[#1B6B46] focus:ring-[#1B6B46]"
            />
            <span>Include live external market news &amp; mandi feed search</span>
          </label>
          <span className="font-mono tabular-nums">
            Inputs ready: 14 history pts · {relevantCrowdReports.length} crowd report
            {relevantCrowdReports.length === 1 ? '' : 's'}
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

      {/* 3-Source Input Signals Strip */}
      <section
        aria-label="Forecast input signals"
        className="grid grid-cols-1 md:grid-cols-3 bg-white border border-[#DCE1D9] rounded-xl divide-y md:divide-y-0 md:divide-x divide-[#DCE1D9]"
      >
        <div className="p-5">
          <div className="text-xs text-[#526158]">01. Historical 14-Day Data</div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-[#111C16] tabular-nums">
            {signalMetrics.slope14dPct > 0 ? '+' : ''}
            {signalMetrics.slope14dPct}%
          </div>
          <div className="text-xs text-[#718077] mt-1 font-mono tabular-nums">
            Range: {formatINRDecimal(signalMetrics.low14d)}–{formatINRDecimal(signalMetrics.high14d)}/{activeView.commodity.unit}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#526158]">02. Crowd Reports ({relevantCrowdReports.length})</div>
          <div className="mt-1.5 font-mono text-sm font-semibold text-[#111C16] tabular-nums">
            {relevantCrowdReports.length === 0
              ? 'No local logs yet'
              : `F: ${signalMetrics.avgFarmer !== null ? formatINRDecimal(signalMetrics.avgFarmer) : '—'} · C: ${signalMetrics.avgConsumer !== null ? formatINRDecimal(signalMetrics.avgConsumer) : '—'}`}
          </div>
          <div className="text-xs text-[#718077] mt-1">
            {signalMetrics.farmerCount} farmer · {signalMetrics.consumerCount} consumer entries
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#526158]">03. External Market Feed</div>
          <div className="mt-1.5 text-sm font-semibold text-[#111C16]">
            {includeExternalFeed
              ? externalSourcesUsed.length > 0
                ? `${externalSourcesUsed.length} web sources pulled`
                : 'Live web search enabled'
              : 'Excluded for this run'}
          </div>
          <div className="text-xs text-[#718077] mt-1">
            {activeView.commodity.externalSources.slice(0, 2).join(' · ')}
          </div>
        </div>
      </section>

      {/* Main Forecast Output & Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#DCE1D9] rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111C16]">
                {activeView.commodity.name} — {selectedMarket.name}
              </h2>
              <p className="text-xs text-[#526158] mt-1">
                {result
                  ? `14-day observed history + ${horizonDays}-day projected retail price range (₹/${activeView.commodity.unit})`
                  : `14-day observed retail prices (₹/${activeView.commodity.unit}). Run forecast to project ahead.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-1.5 text-xs text-[#526158] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showWholesaleLine}
                  onChange={(e) => setShowWholesaleLine(e.target.checked)}
                  className="rounded border-[#DCE1D9] text-[#1B6B46] focus:ring-[#1B6B46]"
                />
                <span>Wholesale line</span>
              </label>
              <div className="font-mono text-sm text-[#526158] tabular-nums">
                Current:{' '}
                <span className="font-semibold text-[#111C16]">
                  {formatINRDecimal(activeView.effectiveRetailPrice)}/{activeView.commodity.unit}
                </span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE1D9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#526158' }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#526158' }}
                  axisLine={false}
                  tickLine={false}
                  domain={['auto', 'auto']}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DCE1D9',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => {
                    if (Array.isArray(value)) {
                      return [`₹${Number(value[0]).toFixed(1)} – ₹${Number(value[1]).toFixed(1)}`, 'Projected Range'];
                    }
                    if (value === null || value === undefined) return ['—', String(name)];
                    return [
                      `₹${Number(value).toFixed(2)}`,
                      name === 'historical' ? 'Observed Retail' : 'Projected Expected',
                    ];
                  }}
                />
                {showWholesaleLine && (
                  <ReferenceLine
                    y={activeView.wholesalePrice}
                    stroke="#526158"
                    strokeDasharray="4 4"
                    label={{
                      value: `Wholesale ₹${activeView.wholesalePrice}`,
                      position: 'insideBottomLeft',
                      fill: '#526158',
                      fontSize: 10,
                    }}
                  />
                )}
                {result && splitLabel && (
                  <ReferenceLine
                    x={splitLabel}
                    stroke="#718077"
                    strokeDasharray="3 3"
                    label={{ value: 'Today', position: 'top', fill: '#526158', fontSize: 11 }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="range"
                  stroke="none"
                  fill="#1B6B46"
                  fillOpacity={0.14}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="historical"
                  stroke="#111C16"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  stroke="#1B6B46"
                  strokeWidth={2.2}
                  strokeDasharray="5 4"
                  dot={{ r: 2.5, fill: '#1B6B46' }}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {externalSourcesUsed.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#DCE1D9]">
              <div className="text-xs font-medium text-[#526158] mb-2">
                External web sources referenced in this forecast
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {externalSourcesUsed.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#1B6B46] hover:underline truncate max-w-[260px]"
                  >
                    {s.title}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Forecast Summary Panel */}
        <div className="lg:col-span-4 bg-white border border-[#DCE1D9] rounded-xl p-6 flex flex-col justify-between">
          {!result ? (
            <div className="my-auto py-8 text-center">
              <div className="w-10 h-10 mx-auto rounded-lg bg-[#EFF2EC] text-[#526158] flex items-center justify-center mb-3">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#111C16]">
                Ready to forecast
              </h3>
              <p className="text-xs text-[#526158] mt-1.5 leading-relaxed max-w-[260px] mx-auto">
                Click Generate Forecast to analyze 14-day prices, {relevantCrowdReports.length} local crowd report
                {relevantCrowdReports.length === 1 ? '' : 's'}, and external mandi conditions for {selectedMarket.name}.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#526158]">{horizonDays}-day outlook</div>
                  <div className="mt-1">
                    <PriceTrendIndicator
                      direction={result.direction}
                      changePct={result.expectedChangePct}
                      size="md"
                    />
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#526158]">Confidence</div>
                  <div className="text-sm font-semibold text-[#111C16] capitalize mt-0.5">
                    {result.confidence}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DCE1D9]">
                <div className="text-xs text-[#526158]">Projected retail range</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[#111C16] tabular-nums">
                  {formatINRDecimal(result.predictedMin)} – {formatINRDecimal(result.predictedMax)}
                </div>
                <div className="text-xs text-[#718077]">
                  per {activeView.commodity.unit} in {selectedMarket.name}
                </div>
              </div>

              <p className="text-sm text-[#111C16] leading-relaxed">{result.summary}</p>

              <div className="pt-4 border-t border-[#DCE1D9]">
                <div className="text-xs font-semibold text-[#111C16] mb-2">Key drivers</div>
                <ul className="space-y-1.5 text-xs text-[#526158] leading-relaxed list-disc pl-4">
                  {result.keyFactors.map((factor, i) => (
                    <li key={i}>{factor}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#DCE1D9] space-y-2.5 text-xs">
                <div>
                  <span className="font-semibold text-[#111C16]">For farmers: </span>
                  <span className="text-[#526158]">{result.farmerAdvice}</span>
                </div>
                <div>
                  <span className="font-semibold text-[#111C16]">For consumers: </span>
                  <span className="text-[#526158]">{result.consumerAdvice}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DCE1D9] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#718077]">
                  {savedNotice ? 'Saved to your account.' : `Signals: ${result.dataSignals.historyPoints}d + ${result.dataSignals.crowdReportsUsed} reports`}
                </span>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || savedNotice}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111C16] bg-[#EFF2EC] hover:bg-[#DCE1D9] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {savedNotice ? 'Saved' : account ? (saving ? 'Saving...' : 'Save') : t('register')}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      </>
      )}

      {/* Saved Forecasts History */}
      <section className="bg-white border border-[#DCE1D9] rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111C16]">
              {t('savedForecasts')}
            </h2>
            <p className="text-xs text-[#526158]">
              Your archived price outlook snapshots linked to your mobile account.
            </p>
          </div>
          {!account && (
            <button
              type="button"
              onClick={onOpenRegistration}
              className="px-3.5 py-2 text-xs font-medium text-[#111C16] bg-[#EFF2EC] hover:bg-[#DCE1D9] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t('register')}
            </button>
          )}
        </div>

        {!account ? (
          <p className="text-sm text-[#526158] py-4 border-t border-[#DCE1D9]">
            Register with your mobile number to save generated forecasts and compare past predictions against actual market rates.
          </p>
        ) : savedPredictions.length === 0 ? (
          <p className="text-sm text-[#526158] py-4 border-t border-[#DCE1D9]">
            No saved forecasts yet. Generate a prediction above and click Save.
          </p>
        ) : (
          <div className="divide-y divide-[#DCE1D9] border-t border-[#DCE1D9]">
            {savedPredictions.map((sp) => (
              <div
                key={sp.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-[200px]">
                  <div className="text-sm font-medium text-[#111C16]">
                    {sp.commodityName} · {sp.marketArea}
                  </div>
                  <div className="text-xs text-[#718077] mt-0.5">
                    {sp.horizonDays}-day window · {sp.confidence} confidence ·{' '}
                    {new Date(sp.createdAtMs).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-5">
                  <PriceTrendIndicator direction={sp.direction} changePct={sp.expectedChangePct} />
                  <div className="font-mono text-xs text-[#111C16] tabular-nums">
                    ₹{sp.predictedMin.toFixed(1)}–₹{sp.predictedMax.toFixed(1)}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePrediction(sp.id)}
                    aria-label={`Delete saved prediction for ${sp.commodityName}`}
                    className="p-1.5 text-[#718077] hover:text-[#B93815] rounded transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
