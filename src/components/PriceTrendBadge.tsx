import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { TrendDirection } from '../types/market';

interface PriceTrendIndicatorProps {
  direction: TrendDirection;
  changePct?: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function PriceTrendIndicator({
  direction,
  changePct,
  showLabel = true,
  size = 'sm',
}: PriceTrendIndicatorProps) {
  const { t } = useI18n();
  const isUp = direction === 'up';
  const isDown = direction === 'down';

  const colorClass = isUp
    ? 'text-[#B93815]'
    : isDown
      ? 'text-[#157347]'
      : 'text-[#475569]';

  const textLabel = isUp ? t('trendRising') : isDown ? t('trendFalling') : t('trendStable');
  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const fontSize = size === 'md' ? 'text-sm font-semibold' : 'text-xs font-medium';

  const formattedPct =
    changePct !== undefined
      ? `${changePct > 0 ? '+' : ''}${changePct.toFixed(1)}%`
      : null;

  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${colorClass} ${fontSize}`}>
      {isUp && <ArrowUpRight className={iconSize} aria-hidden="true" />}
      {isDown && <ArrowDownRight className={iconSize} aria-hidden="true" />}
      {!isUp && !isDown && <ArrowRight className={iconSize} aria-hidden="true" />}
      {showLabel && <span>{textLabel}</span>}
      {formattedPct !== null && (
        <span className="font-mono tabular-nums">
          {showLabel ? `(${formattedPct})` : formattedPct}
        </span>
      )}
    </span>
  );
}
