import { Plus } from 'lucide-react';
import { MessageKey, useI18n } from '../lib/i18n';

export type NavTab = 'prices' | 'predictions' | 'reports' | 'sources';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenReportModal: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; key: MessageKey }> = [
  { id: 'prices', key: 'navPrices' },
  { id: 'predictions', key: 'navPredictions' },
  { id: 'reports', key: 'navReports' },
  { id: 'sources', key: 'navSources' },
];

export function Header({ activeTab, onSelectTab, onOpenReportModal }: HeaderProps) {
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DCE1D9]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('prices')}
          className="font-display text-xl font-bold tracking-tight text-[#111C16] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B46]"
        >
          Pricexact
        </button>

        {/* Zone 2: 4 clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden sm:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B46] ${
                  isActive
                    ? 'text-[#111C16] font-semibold'
                    : 'text-[#526158] hover:text-[#111C16]'
                }`}
              >
                {t(item.key)}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1B6B46]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <button
          type="button"
          onClick={onOpenReportModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B46]"
        >
          <Plus className="w-4 h-4" />
          {t('reportPrice')}
        </button>
      </div>

      {/* Compact mobile nav row */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden flex items-center justify-around border-t border-[#DCE1D9] px-2 bg-white"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative py-2.5 px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[#111C16] font-semibold' : 'text-[#526158]'
              }`}
            >
              {t(item.key)}
              {isActive && (
                <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#1B6B46]" />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
