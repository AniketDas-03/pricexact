import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ShieldCheck, X } from 'lucide-react';
import { COMMODITIES, MARKET_AREAS } from '../data/markets';
import { useI18n } from '../lib/i18n';
import { getISTDateKey, PublicAccount } from '../lib/registration';
import { PriceReport, PriceUnit, QualityGrade, ReportRole } from '../types/market';

interface SubmitPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMarketArea: string;
  defaultCommodityId?: string;
  editingReport?: PriceReport | null;
  allReports: PriceReport[];
  account: PublicAccount | null;
  onOpenRegistration: () => void;
  onEditExistingReport: (report: PriceReport) => void;
  onSubmitReport: (payload: {
    commodityId: string;
    marketArea: string;
    role: ReportRole;
    pricePerUnit: number;
    unit: PriceUnit;
    quantity: number;
    qualityGrade: QualityGrade;
    notes: string;
    editingId?: string;
  }) => Promise<void>;
}

export function SubmitPriceModal({
  isOpen,
  onClose,
  defaultMarketArea,
  defaultCommodityId,
  editingReport,
  allReports,
  account,
  onOpenRegistration,
  onEditExistingReport,
  onSubmitReport,
}: SubmitPriceModalProps) {
  const { t } = useI18n();
  const [marketArea, setMarketArea] = useState(defaultMarketArea);
  const [commodityId, setCommodityId] = useState(defaultCommodityId || COMMODITIES[0].id);
  const [priceInput, setPriceInput] = useState('');
  const [unit, setUnit] = useState<PriceUnit>('kg');
  const [quantityInput, setQuantityInput] = useState('5');
  const [qualityGrade, setQualityGrade] = useState<QualityGrade>('standard');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const assignedRole: ReportRole =
    account?.role === 'farmer' ? 'farmer' : 'consumer';

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingReport) {
      setMarketArea(editingReport.marketArea);
      setCommodityId(editingReport.commodityId);
      setPriceInput(String(editingReport.pricePerUnit));
      setUnit(editingReport.unit);
      setQuantityInput(String(editingReport.quantity));
      setQualityGrade(editingReport.qualityGrade);
      setNotes(editingReport.notes);
    } else {
      const targetCommodity =
        COMMODITIES.find((c) => c.id === (defaultCommodityId || COMMODITIES[0].id)) ||
        COMMODITIES[0];
      setMarketArea(defaultMarketArea);
      setCommodityId(targetCommodity.id);
      setUnit(targetCommodity.unit);
      setPriceInput('');
      setQuantityInput(assignedRole === 'farmer' ? '250' : '5');
      setQualityGrade('standard');
      setNotes('');
    }
  }, [isOpen, editingReport, defaultMarketArea, defaultCommodityId, assignedRole]);

  const selectedCommodity =
    COMMODITIES.find((c) => c.id === commodityId) || COMMODITIES[0];

  const todayKey = useMemo(() => getISTDateKey(), [isOpen]);

  // Check if user already submitted today for (marketArea, commodityId)
  const existingTodayReport = useMemo(() => {
    if (!account || editingReport) return null;
    return (
      allReports.find((r) => {
        if (r.authorId !== account.id) return false;
        if (r.marketArea !== marketArea || r.commodityId !== commodityId) return false;
        const rDate = r.dateKey || getISTDateKey(new Date(r.createdAtMs));
        return rDate === todayKey;
      }) || null
    );
  }, [account, editingReport, allReports, marketArea, commodityId, todayKey]);

  const handleCommodityChange = (nextId: string) => {
    setCommodityId(nextId);
    const found = COMMODITIES.find((c) => c.id === nextId);
    if (found) setUnit(found.unit);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (existingTodayReport && !editingReport) {
      setError(t('dailyLimitDesc'));
      return;
    }

    const priceVal = Number(priceInput);
    const qtyVal = Number(quantityInput);

    if (!Number.isFinite(priceVal) || priceVal <= 0 || priceVal > 250000) {
      setError('Enter a valid price per unit between ₹1 and ₹250,000.');
      return;
    }
    if (!Number.isFinite(qtyVal) || qtyVal <= 0 || qtyVal > 500000) {
      setError('Enter a valid quantity greater than 0.');
      return;
    }
    if (notes.trim().length > 280) {
      setError('Notes must be 280 characters or fewer.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitReport({
        commodityId,
        marketArea,
        role: assignedRole,
        pricePerUnit: Number(priceVal.toFixed(2)),
        unit,
        quantity: Number(qtyVal.toFixed(2)),
        qualityGrade,
        notes: notes.trim(),
        editingId: editingReport?.id,
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit price report.';
      if (msg === 'DAILY_LIMIT_REACHED') {
        setError(t('dailyLimitDesc'));
      } else {
        setError(
          msg.startsWith('{')
            ? 'Could not save report. Ensure your account is registered and you have not already submitted this item at this market today.'
            : msg,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111C16]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-price-title"
    >
      <div className="w-full max-w-lg bg-white border border-[#DCE1D9] rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#DCE1D9] flex items-center justify-between gap-4">
          <div>
            <h2 id="report-price-title" className="font-display text-lg font-semibold text-[#111C16]">
              {editingReport ? 'Edit Price Report' : t('reportPrice')}
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              One price submission per market area and item per day ({todayKey} IST).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#526158] hover:text-[#111C16] hover:bg-[#EFF2EC] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto px-scroll">
          {!account ? (
            <div className="py-2 space-y-4">
              <div className="text-sm font-semibold text-[#111C16]">
                {t('registerTitle')}
              </div>
              <p className="text-sm text-[#526158] leading-relaxed">
                {t('registerSubtitle')}
              </p>
              <ul className="text-xs text-[#526158] space-y-1.5 list-disc pl-4">
                <li>{t('customerRoleTitle')}: {t('customerRoleDesc')}</li>
                <li>{t('farmerRoleTitle')}: {t('farmerRoleDesc')}</li>
              </ul>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRegistration();
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t('register')}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-[#526158] hover:bg-[#EFF2EC] rounded-lg cursor-pointer"
                >
                  {t('cancel')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Locked verified role bar */}
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#EFF2EC] border border-[#DCE1D9] rounded-lg text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#111C16]">
                  <ShieldCheck className="w-4 h-4 text-[#1B6B46]" />
                  {assignedRole === 'farmer' ? t('farmerSold') : t('consumerBought')} · {account.displayLabel}
                </span>
                <span className="text-[#526158] font-mono tabular-nums">
                  {account.mobileMasked}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="report-market" className="block text-xs font-medium text-[#526158] mb-1">
                    Market area
                  </label>
                  <select
                    id="report-market"
                    value={marketArea}
                    disabled={Boolean(editingReport)}
                    onChange={(e) => setMarketArea(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] disabled:bg-[#F6F7F4] disabled:text-[#526158] focus:outline-none focus:border-[#1B6B46]"
                  >
                    {MARKET_AREAS.map((area) => (
                      <option key={area.id} value={area.name}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="report-item" className="block text-xs font-medium text-[#526158] mb-1">
                    Agricultural item
                  </label>
                  <select
                    id="report-item"
                    value={commodityId}
                    disabled={Boolean(editingReport)}
                    onChange={(e) => handleCommodityChange(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] disabled:bg-[#F6F7F4] disabled:text-[#526158] focus:outline-none focus:border-[#1B6B46]"
                  >
                    {COMMODITIES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {existingTodayReport && !editingReport && (
                <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg space-y-2">
                  <div className="flex items-start gap-2 text-xs font-semibold text-[#92400E]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t('dailyLimitTitle')}</span>
                  </div>
                  <p className="text-xs text-[#92400E] leading-relaxed">
                    {t('dailyLimitDesc')}
                  </p>
                  <button
                    type="button"
                    onClick={() => onEditExistingReport(existingTodayReport)}
                    className="text-xs font-semibold text-[#1B6B46] hover:underline cursor-pointer"
                  >
                    {t('editTodaysReport')} (₹{existingTodayReport.pricePerUnit}/{existingTodayReport.unit})
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="report-price" className="block text-xs font-medium text-[#526158] mb-1">
                    {t('pricePerUnit')}
                  </label>
                  <input
                    id="report-price"
                    type="number"
                    step="0.5"
                    min="1"
                    max="250000"
                    required
                    disabled={Boolean(existingTodayReport)}
                    placeholder={`e.g. ${selectedCommodity.baseRetail}`}
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] disabled:bg-[#F6F7F4] focus:outline-none focus:border-[#1B6B46]"
                  />
                </div>

                <div>
                  <label htmlFor="report-unit" className="block text-xs font-medium text-[#526158] mb-1">
                    Unit
                  </label>
                  <select
                    id="report-unit"
                    value={unit}
                    disabled={Boolean(editingReport) || Boolean(existingTodayReport)}
                    onChange={(e) => setUnit(e.target.value as PriceUnit)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] disabled:bg-[#F6F7F4] focus:outline-none focus:border-[#1B6B46]"
                  >
                    <option value="kg">per kg</option>
                    <option value="quintal">per quintal</option>
                    <option value="dozen">per dozen</option>
                    <option value="litre">per litre</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="report-qty" className="block text-xs font-medium text-[#526158] mb-1">
                    {t('quantity')} ({unit})
                  </label>
                  <input
                    id="report-qty"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="500000"
                    required
                    disabled={Boolean(existingTodayReport)}
                    value={quantityInput}
                    onChange={(e) => setQuantityInput(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] disabled:bg-[#F6F7F4] focus:outline-none focus:border-[#1B6B46]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#526158] mb-1.5">
                  {t('lotQuality')}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFF2EC] rounded-lg">
                  {(
                    [
                      { id: 'grade_a', label: 'Grade A' },
                      { id: 'standard', label: 'Standard' },
                      { id: 'bulk', label: 'Bulk / Fair' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      disabled={Boolean(existingTodayReport)}
                      onClick={() => setQualityGrade(g.id)}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed ${
                        qualityGrade === g.id
                          ? 'bg-white text-[#111C16] shadow-xs'
                          : 'text-[#526158] hover:text-[#111C16]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="report-notes" className="block text-xs font-medium text-[#526158] mb-1">
                  {t('marketNote')}
                </label>
                <textarea
                  id="report-notes"
                  rows={2}
                  maxLength={280}
                  disabled={Boolean(existingTodayReport)}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate location, arrival volume, freshness, or transport note..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] resize-none disabled:bg-[#F6F7F4] focus:outline-none focus:border-[#1B6B46]"
                />
                <div className="text-right text-[11px] text-[#718077] font-mono tabular-nums">
                  {notes.length}/280
                </div>
              </div>

              {error && (
                <p className="text-sm text-[#B93815] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#DCE1D9]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#526158] hover:text-[#111C16] hover:bg-[#EFF2EC] rounded-lg transition-colors cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting || Boolean(existingTodayReport)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting
                    ? 'Saving...'
                    : editingReport
                      ? t('saveChanges')
                      : t('publishReport')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
