import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LineChart as ChartIcon, Plus, Sprout, X } from 'lucide-react';
import { formatINRDecimal, getImageForKey } from '../data/markets';
import { ComputedCommodityMarketView, MarketArea, PriceReport } from '../types/market';
import { PriceTrendIndicator } from './PriceTrendBadge';

interface CommodityDetailDrawerProps {
  view: ComputedCommodityMarketView | null;
  market: MarketArea;
  reports: PriceReport[];
  onClose: () => void;
  onPredict: (commodityId: string) => void;
  onReportPrice: (commodityId: string) => void;
}

export function CommodityDetailDrawer({
  view,
  market,
  reports,
  onClose,
  onPredict,
  onReportPrice,
}: CommodityDetailDrawerProps) {
  if (!view) return null;

  const { commodity } = view;
  const itemReports = reports
    .filter((r) => r.commodityId === commodity.id && r.marketArea === market.name)
    .slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#111C16]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${commodity.name} price details`}
    >
      <div className="flex-1" onClick={onClose} />
      <aside className="w-full max-w-xl bg-white border-l border-[#DCE1D9] h-full overflow-y-auto px-scroll flex flex-col">
        {/* Header image strip */}
        <div className="relative h-44 w-full bg-[#EFF2EC] shrink-0 overflow-hidden">
          <img
            src={getImageForKey(commodity.imageKey)}
            alt={commodity.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111C16]/80 via-[#111C16]/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="absolute top-4 right-4 p-2 rounded-lg bg-white/90 hover:bg-white text-[#111C16] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="text-xs text-white/80">
              {commodity.category} · {commodity.localName} · {market.name}
            </div>
            <h2 className="font-display text-2xl font-semibold mt-0.5">{commodity.name}</h2>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Price breakdown row */}
          <div className="grid grid-cols-3 gap-4 pb-6 border-b border-[#DCE1D9]">
            <div>
              <div className="text-xs text-[#526158]">Retail (Consumer)</div>
              <div className="mt-1 font-mono text-xl font-semibold text-[#111C16] tabular-nums">
                {formatINRDecimal(view.effectiveRetailPrice)}
              </div>
              <div className="text-xs text-[#718077]">per {commodity.unit}</div>
            </div>
            <div>
              <div className="text-xs text-[#526158]">Wholesale Mandi</div>
              <div className="mt-1 font-mono text-xl font-semibold text-[#111C16] tabular-nums">
                {formatINRDecimal(view.wholesalePrice)}
              </div>
              <div className="text-xs text-[#718077]">per {commodity.unit}</div>
            </div>
            <div>
              <div className="text-xs text-[#526158]">Farm-gate (Farmer)</div>
              <div className="mt-1 font-mono text-xl font-semibold text-[#111C16] tabular-nums">
                {formatINRDecimal(view.farmGatePrice)}
              </div>
              <div className="text-xs text-[#718077]">
                {view.farmToRetailSpreadPct}% spread
              </div>
            </div>
          </div>

          {/* Trend & actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PriceTrendIndicator direction={view.trend} changePct={view.change7dPct} size="md" />
              <span className="text-xs text-[#718077]">7-day change · {view.lastUpdatedLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onReportPrice(commodity.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111C16] bg-[#EFF2EC] hover:bg-[#DCE1D9] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Rate
              </button>
              <button
                type="button"
                onClick={() => onPredict(commodity.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChartIcon className="w-3.5 h-3.5" />
                Forecast Trend
              </button>
            </div>
          </div>

          {/* 14-day chart */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#111C16]">14-day Price Trajectory</h3>
              <div className="flex items-center gap-3 text-[11px] text-[#526158]">
                <span>Retail (solid)</span>
                <span>Wholesale</span>
                <span>Farm-gate</span>
              </div>
            </div>
            <div className="h-56 w-full bg-[#F6F7F4] rounded-lg p-3 border border-[#DCE1D9]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={view.history} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="retailFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B6B46" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#1B6B46" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE1D9" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#526158' }}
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
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #DCE1D9',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, name: unknown) => [
                      `₹${Number(val).toFixed(2)}`,
                      String(name) === 'retail'
                        ? 'Retail'
                        : String(name) === 'wholesale'
                          ? 'Wholesale'
                          : 'Farm-gate',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="retail"
                    stroke="#1B6B46"
                    strokeWidth={2}
                    fill="url(#retailFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="wholesale"
                    stroke="#526158"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="farm"
                    stroke="#B93815"
                    strokeWidth={1.5}
                    strokeDasharray="2 3"
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Supply note & sources */}
          <div className="pt-4 border-t border-[#DCE1D9] space-y-2">
            <h3 className="text-sm font-semibold text-[#111C16]">Supply &amp; Source Context</h3>
            <p className="text-sm text-[#526158] leading-relaxed">{commodity.supplyNote}</p>
            <div className="text-xs text-[#718077]">
              Reference feeds: {commodity.externalSources.join(' · ')}
            </div>
          </div>

          {/* Recent local crowd reports */}
          <div className="pt-4 border-t border-[#DCE1D9]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#111C16]">
                Local Crowd Reports ({itemReports.length})
              </h3>
              <button
                type="button"
                onClick={() => onReportPrice(commodity.id)}
                className="text-xs font-medium text-[#1B6B46] hover:underline cursor-pointer"
              >
                Add yours
              </button>
            </div>
            {itemReports.length === 0 ? (
              <div className="flex items-start gap-3 p-4 bg-[#F6F7F4] rounded-lg border border-[#DCE1D9]">
                <Sprout className="w-4 h-4 text-[#526158] mt-0.5 shrink-0" />
                <p className="text-xs text-[#526158] leading-relaxed">
                  No community logs submitted yet for {commodity.name} at {market.name}. Log what you bought or sold today to refine the live price.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#DCE1D9] border-t border-b border-[#DCE1D9]">
                {itemReports.map((r) => (
                  <div key={r.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#526158]">
                        {r.role === 'farmer' ? 'Farmer sold' : 'Consumer bought'} · {r.authorDisplay}
                      </div>
                      {r.notes && (
                        <p className="text-xs text-[#111C16] mt-1">{r.notes}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold text-[#111C16] tabular-nums">
                        ₹{r.pricePerUnit}/{r.unit}
                      </div>
                      <div className="text-[11px] text-[#718077] font-mono tabular-nums">
                        {r.quantity} {r.unit}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
