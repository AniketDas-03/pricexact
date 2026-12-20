import { FormEvent, useState } from 'react';
import { Globe, Loader2, ShieldCheck } from 'lucide-react';
import { LANGUAGE_OPTIONS, useI18n } from '../lib/i18n';
import { PublicAccount } from '../lib/registration';

interface UtilityBarProps {
  account: PublicAccount | null;
  onOpenRegister: () => void;
}

export function UtilityBar({ account, onOpenRegister }: UtilityBarProps) {
  const { language, isTranslating, translateError, t, changeLanguage } = useI18n();
  const [showCustom, setShowCustom] = useState(false);
  const [customLang, setCustomLang] = useState('');

  const handleSelectChange = (val: string) => {
    if (val === '__custom__') {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    void changeLanguage(val);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = customLang.trim();
    if (!cleaned) return;
    const slug = cleaned.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24);
    setShowCustom(false);
    setCustomLang('');
    void changeLanguage(slug, cleaned);
  };

  const knownValue = LANGUAGE_OPTIONS.some((l) => l.code === language) ? language : '__custom__';

  return (
    <div className="bg-[#EFF2EC] border-b border-[#DCE1D9]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#526158]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{t('viewingFree')}</span>
          <span aria-hidden="true" className="text-[#AEB8A9]">·</span>
          {account ? (
            <button
              type="button"
              onClick={onOpenRegister}
              className="inline-flex items-center gap-1.5 font-medium text-[#1B6B46] hover:underline cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {t('registeredAs')}{' '}
                {account.role === 'farmer' ? t('farmer') : t('customer')} ({account.mobileMasked})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRegister}
              className="font-medium text-[#1B6B46] hover:underline cursor-pointer"
            >
              {t('register')} ({t('farmer')} / {t('customer')})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isTranslating && (
            <span className="inline-flex items-center gap-1 text-[#1B6B46] font-medium">
              <Loader2 className="w-3 h-3 animate-spin" />
              {t('translating')}
            </span>
          )}
          {translateError && (
            <span className="text-[#B93815]">{translateError}</span>
          )}
          <div className="inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#526158]" aria-hidden="true" />
            <label htmlFor="px-lang-select" className="sr-only">
              {t('language')}
            </label>
            <select
              id="px-lang-select"
              value={showCustom ? '__custom__' : knownValue}
              onChange={(e) => handleSelectChange(e.target.value)}
              disabled={isTranslating}
              className="h-7 px-2 text-xs font-medium bg-white border border-[#DCE1D9] rounded-md text-[#111C16] focus:outline-none focus:border-[#1B6B46] cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
              <option value="__custom__">Other language...</option>
            </select>
          </div>

          {showCustom && (
            <form onSubmit={handleCustomSubmit} className="inline-flex items-center gap-1.5">
              <input
                type="text"
                value={customLang}
                onChange={(e) => setCustomLang(e.target.value)}
                placeholder={t('customLanguagePlaceholder')}
                className="h-7 w-44 px-2 text-xs bg-white border border-[#DCE1D9] rounded-md text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
              />
              <button
                type="submit"
                disabled={isTranslating || !customLang.trim()}
                className="h-7 px-2.5 text-xs font-medium text-white bg-[#1B6B46] hover:bg-[#145336] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {t('applyLanguage')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
