import { useState } from 'react';
import { ExternalLink, Globe, Loader2, RefreshCw } from 'lucide-react';
import { COMMODITIES, MARKET_AREAS } from '../data/markets';
import { useI18n } from '../lib/i18n';
import { ExternalFeedResult, MarketArea } from '../types/market';

interface SourcesViewProps {
  selectedMarket: MarketArea;
  onSelectMarket: (marketId: string) => void;
}

export function SourcesView({ selectedMarket, onSelectMarket }: SourcesViewProps) {
  const { t } = useI18n();
  const [commodityName, setCommodityName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feed, setFeed] = useState<ExternalFeedResult | null>(null);

  const handleFetchBrief = async () => {
    setError('');
    setLoading(true);
    try {
      const resp = await fetch('/api/external-feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketArea: selectedMarket.name,
          commodityName,
          state: selectedMarket.state,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not load external market brief.');
      }
      setFeed(data as ExternalFeedResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach external feed service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Live Web Market Research */}
      <section className="bg-white border border-[#DCE1D9] rounded-xl p-6 sm:p-8">
        <div className="max-w-2xl">
          <div className="text-xs text-[#526158]">
            Agmarknet · West Bengal mandi bulletins · Regional news
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111C16] mt-1.5">
            {t('sourcesTitle')}
          </h1>
          <p className="text-sm text-[#526158] mt-2 leading-relaxed">
            Pull current external mandi updates, arrival reports, and weather signals for {selectedMarket.name} to cross-check crowdsourced prices.
          </p>
        </div>

        <div className="mt-6 pt-6 border-t border-[#DCE1D9] flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1 max-w-xs">
            <label htmlFor="src-market" className="block text-xs font-medium text-[#526158] mb-1.5">
              Market area
            </label>
            <select
              id="src-market"
              value={selectedMarket.id}
              onChange={(e) => onSelectMarket(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
            >
              {MARKET_AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name} ({area.district})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[200px] flex-1 max-w-xs">
            <label htmlFor="src-item" className="block text-xs font-medium text-[#526158] mb-1.5">
              Focus commodity (optional)
            </label>
            <select
              id="src-item"
              value={commodityName}
              onChange={(e) => setCommodityName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
            >
              <option value="">All regional staples</option>
              {COMMODITIES.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleFetchBrief}
            disabled={loading}
            className="h-10 inline-flex items-center gap-2 px-5 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Searching feeds...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                {t('fetchMarketBrief')}
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3.5 text-sm text-[#B93815] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
            {error}
          </div>
        )}

        {feed && (
          <div className="mt-6 pt-6 border-t border-[#DCE1D9] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#718077]">
              <span>
                {feed.marketArea} · {feed.commodityName}
              </span>
              <span className="font-mono tabular-nums">
                Fetched {new Date(feed.fetchedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <div className="text-sm text-[#111C16] leading-relaxed whitespace-pre-line max-w-3xl">
              {feed.brief}
            </div>

            {feed.sources.length > 0 && (
              <div className="pt-4 border-t border-[#DCE1D9]">
                <div className="text-xs font-semibold text-[#111C16] mb-2.5">
                  Cited Web Sources
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {feed.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#F6F7F4] hover:bg-[#EFF2EC] border border-[#DCE1D9] rounded-lg text-xs text-[#111C16] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Globe className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" />
                        <span className="truncate">{src.title}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#718077] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Tracked Regional Markets Index */}
      <section className="bg-white border border-[#DCE1D9] rounded-xl overflow-hidden">
        <div className="p-6 border-b border-[#DCE1D9]">
          <h2 className="font-display text-xl font-semibold text-[#111C16]">
            {t('regionalIndexTitle')}
          </h2>
          <p className="text-xs text-[#526158] mt-1">
            Price index calibrated relative to Howrah Dakshin (100 = Howrah Dakshin baseline). Select any area to inspect its live prices.
          </p>
        </div>

        <div className="overflow-x-auto px-scroll">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[#F6F7F4] border-b border-[#DCE1D9] text-xs font-medium text-[#526158]">
                <th className="py-3 px-5">Market Area</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Price Index</th>
                <th className="py-3 px-4">Supply Note</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1D9] text-sm">
              {MARKET_AREAS.map((area) => {
                const indexVal = Math.round(area.priceFactor * 100);
                const isSelected = area.id === selectedMarket.id;
                return (
                  <tr
                    key={area.id}
                    className={isSelected ? 'bg-[#EFF2EC]/60' : 'hover:bg-[#F6F7F4]/70'}
                  >
                    <td className="py-3 px-5">
                      <div className="font-medium text-[#111C16]">{area.name}</div>
                      <div className="text-xs text-[#718077]">{area.district}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526158]">{area.marketType}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#111C16] tabular-nums">
                      {indexVal}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526158] max-w-[300px]">
                      {area.arrivalNote}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectMarket(area.id)}
                        className="text-xs font-medium text-[#1B6B46] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {isSelected ? 'Selected' : 'View prices'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
