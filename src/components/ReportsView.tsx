import { useMemo, useState } from 'react';
import { LogOut, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { MARKET_AREAS, REFERENCE_MARKET_NOTES } from '../data/markets';
import { useI18n } from '../lib/i18n';
import { PublicAccount } from '../lib/registration';
import { PriceReport } from '../types/market';

interface ReportsViewProps {
  selectedMarketName: string;
  reports: PriceReport[];
  account: PublicAccount | null;
  loadingReports: boolean;
  onOpenRegistration: () => void;
  onLogout: () => Promise<void>;
  onOpenNewReport: () => void;
  onEditReport: (report: PriceReport) => void;
  onDeleteReport: (report: PriceReport) => Promise<void>;
}

export function ReportsView({
  selectedMarketName,
  reports,
  account,
  loadingReports,
  onOpenRegistration,
  onLogout,
  onOpenNewReport,
  onEditReport,
  onDeleteReport,
}: ReportsViewProps) {
  const { t, tCategory } = useI18n();
  const [roleFilter, setRoleFilter] = useState<'all' | 'farmer' | 'consumer'>('all');
  const [marketFilter, setMarketFilter] = useState<string>('ALL');

  const combinedRows = useMemo(() => {
    const live = reports.map((r) => ({ ...r, isBaseline: false }));
    const baseline = REFERENCE_MARKET_NOTES.map((b) => ({
      id: b.id,
      commodityId: b.commodityId,
      commodityName: b.commodityName,
      category: b.category,
      marketArea: b.marketArea,
      role: b.role,
      transactionType: b.transactionType,
      pricePerUnit: b.pricePerUnit,
      unit: b.unit,
      quantity: b.quantity,
      qualityGrade: b.qualityGrade,
      notes: b.notes,
      authorId: 'baseline',
      authorDisplay: b.sourceLabel,
      status: 'published' as const,
      createdAtMs: Date.now() - 86400000,
      isBaseline: true,
    }));

    return [...live, ...baseline].filter((row) => {
      if (roleFilter !== 'all' && row.role !== roleFilter) return false;
      if (marketFilter !== 'ALL' && row.marketArea !== marketFilter) return false;
      return true;
    });
  }, [reports, roleFilter, marketFilter]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#DCE1D9] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <div className="text-xs text-[#526158]">
            {t('viewingFree')}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111C16] mt-1.5">
            {t('reportsTitle')}
          </h1>
          <p className="text-sm text-[#526158] mt-1.5 max-w-xl leading-relaxed">
            {t('reportsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {account ? (
            <div className="flex items-center gap-3 pr-2 border-r border-[#DCE1D9]">
              <button
                type="button"
                onClick={onOpenRegistration}
                className="text-right cursor-pointer"
              >
                <div className="inline-flex items-center gap-1 text-xs font-medium text-[#111C16]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1B6B46]" />
                  {account.displayLabel}
                </div>
                <div className="text-[11px] text-[#718077] font-mono tabular-nums">
                  {account.mobileMasked}
                </div>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title={t('signOut')}
                className="p-2 text-[#526158] hover:text-[#111C16] hover:bg-[#EFF2EC] rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenRegistration}
              className="px-4 py-2 text-sm font-medium text-[#111C16] bg-[#EFF2EC] hover:bg-[#DCE1D9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('register')}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('submitReport')}
          </button>
        </div>
      </section>

      <section className="bg-white border border-[#DCE1D9] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DCE1D9] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-[#EFF2EC] rounded-lg">
            {(
              [
                { id: 'all', label: t('allReports') },
                { id: 'farmer', label: t('farmerSold') },
                { id: 'consumer', label: t('consumerBought') },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRoleFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  roleFilter === f.id
                    ? 'bg-white text-[#111C16] shadow-xs'
                    : 'text-[#526158] hover:text-[#111C16]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value)}
              aria-label="Filter reports by market"
              className="h-9 px-3 text-xs font-medium bg-[#F6F7F4] border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
            >
              <option value="ALL">{t('filterAll')}</option>
              {MARKET_AREAS.map((area) => (
                <option key={area.id} value={area.name}>
                  {area.name}
                </option>
              ))}
            </select>
            {marketFilter !== selectedMarketName && (
              <button
                type="button"
                onClick={() => setMarketFilter(selectedMarketName)}
                className="text-xs font-medium text-[#1B6B46] hover:underline whitespace-nowrap cursor-pointer"
              >
                {selectedMarketName}
              </button>
            )}
          </div>
        </div>

        {loadingReports ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-12 bg-[#EFF2EC] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : combinedRows.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#111C16]">{t('noMatchingItems')}</p>
            <button
              type="button"
              onClick={onOpenNewReport}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg cursor-pointer"
            >
              {t('submitReport')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto px-scroll">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-[#F6F7F4] border-b border-[#DCE1D9] text-xs font-medium text-[#526158]">
                  <th className="py-3 px-5">{t('colCommodity')}</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">{t('pricePerUnit')}</th>
                  <th className="py-3 px-4 text-right">{t('quantity')}</th>
                  <th className="py-3 px-4">{t('marketNote')}</th>
                  <th className="py-3 px-5 text-right">Contributor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1D9] text-sm">
                {combinedRows.map((row) => {
                  const isOwn = Boolean(account && !row.isBaseline && row.authorId === account.id);
                  return (
                    <tr key={row.id} className="hover:bg-[#F6F7F4]/70 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-medium text-[#111C16]">{row.commodityName}</div>
                        <div className="text-xs text-[#718077]">
                          {row.marketArea} · {tCategory(row.category)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#526158]">
                        {row.role === 'farmer' ? t('farmerSold') : t('consumerBought')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#111C16] tabular-nums">
                        ₹{row.pricePerUnit}
                        <span className="text-[11px] font-sans font-normal text-[#718077]">
                          /{row.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#526158] tabular-nums">
                        {row.quantity} {row.unit}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#526158] max-w-[260px]">
                        <span className="line-clamp-2">{row.notes || '—'}</span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xs text-[#718077]">
                            {row.authorDisplay}
                          </span>
                          {isOwn && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditReport(row)}
                                aria-label="Edit report"
                                className="p-1 text-[#526158] hover:text-[#1B6B46] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteReport(row)}
                                aria-label="Delete report"
                                className="p-1 text-[#526158] hover:text-[#B93815] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
