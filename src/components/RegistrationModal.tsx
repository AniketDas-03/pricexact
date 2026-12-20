import { FormEvent, useEffect, useState } from 'react';
import { AlertTriangle, Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { MemberRole, normalizeMobile, PublicAccount } from '../lib/registration';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: PublicAccount | null;
  onRegister: (payload: {
    role: MemberRole;
    mobileNumber: string;
    location?: string;
  }) => Promise<void>;
  onLogin: (mobileNumber: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function RegistrationModal({
  isOpen,
  onClose,
  account,
  onRegister,
  onLogin,
  onLogout,
}: RegistrationModalProps) {
  const { t } = useI18n();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [role, setRole] = useState<MemberRole>('customer');
  const [mobileInput, setMobileInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [urbanRejection, setUrbanRejection] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setUrbanRejection(null);
  }, [isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setUrbanRejection(null);

    const mobileCheck = normalizeMobile(mobileInput);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error || 'Enter a valid mobile number.');
      return;
    }

    if (mode === 'login') {
      setSubmitting(true);
      try {
        await onLogin(mobileCheck.normalized);
        setMobileInput('');
        onClose();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to log in.';
        if (msg === 'ACCOUNT_NOT_FOUND') {
          setError(t('accountNotFoundError'));
        } else {
          setError(msg);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (role === 'farmer') {
      const cleanedLoc = locationInput.trim();
      if (cleanedLoc.length < 4) {
        setError('Please enter your rural village, block, or gram panchayat location.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await onRegister({
        role,
        mobileNumber: mobileCheck.normalized,
        location: role === 'farmer' ? locationInput.trim() : undefined,
      });
      setMobileInput('');
      setLocationInput('');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg === 'DUPLICATE_MOBILE') {
        setError(t('duplicateMobileError'));
      } else if (msg.startsWith('URBAN_LOCATION:')) {
        setUrbanRejection(msg.slice('URBAN_LOCATION:'.length));
      } else {
        setError(msg);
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
      aria-labelledby="px-register-title"
    >
      <div className="w-full max-w-lg bg-white border border-[#DCE1D9] rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#DCE1D9] flex items-center justify-between gap-4">
          <div>
            <h2 id="px-register-title" className="font-display text-lg font-semibold text-[#111C16]">
              {account ? t('registeredAs') : mode === 'login' ? t('loginTab') : t('registerTitle')}
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              {t('registerSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-2 text-[#526158] hover:text-[#111C16] hover:bg-[#EFF2EC] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto px-scroll">
          {account ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-[#EFF2EC] border border-[#DCE1D9] rounded-lg">
                <ShieldCheck className="w-5 h-5 text-[#1B6B46] mt-0.5 shrink-0" />
                <div className="text-sm">
                  <div className="font-semibold text-[#111C16]">
                    {account.role === 'farmer' ? t('farmer') : t('customer')} ({account.displayLabel})
                  </div>
                  <div className="text-xs text-[#526158] mt-1 font-mono tabular-nums">
                    {t('mobileLabel')}: {account.mobileMasked}
                  </div>
                  {account.role === 'farmer' && account.locationText && (
                    <div className="text-xs text-[#526158] mt-1">
                      {t('locationLabel')}:{' '}
                      <span className="font-medium text-[#111C16]">{account.locationText}</span>
                    </div>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#718077] leading-relaxed">
                Each mobile number is permanently linked to a single account. You can submit one price per market area and commodity each day.
              </p>
              <div className="pt-3 border-t border-[#DCE1D9] flex items-center justify-between">
                <button
                  type="button"
                  onClick={async () => {
                    await onLogout();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B93815] hover:bg-[#FEF3F2] rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t('signOut')}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Register / Log in tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF2EC] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setUrbanRejection(null);
                  }}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#111C16] shadow-xs'
                      : 'text-[#526158] hover:text-[#111C16]'
                  }`}
                >
                  {t('registerTab')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setUrbanRejection(null);
                  }}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#111C16] shadow-xs'
                      : 'text-[#526158] hover:text-[#111C16]'
                  }`}
                >
                  {t('loginTab')}
                </button>
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRole('customer');
                      setUrbanRejection(null);
                      setError('');
                    }}
                    className={`p-3.5 text-left rounded-lg border transition-colors cursor-pointer ${
                      role === 'customer'
                        ? 'border-[#1B6B46] bg-[#EFF2EC]/60'
                        : 'border-[#DCE1D9] bg-white hover:border-[#AEB8A9]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#111C16]">
                      {t('customerRoleTitle')}
                    </div>
                    <div className="text-xs text-[#526158] mt-1 leading-snug">
                      {t('customerRoleDesc')}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRole('farmer');
                      setError('');
                    }}
                    className={`p-3.5 text-left rounded-lg border transition-colors cursor-pointer ${
                      role === 'farmer'
                        ? 'border-[#1B6B46] bg-[#EFF2EC]/60'
                        : 'border-[#DCE1D9] bg-white hover:border-[#AEB8A9]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#111C16]">
                      {t('farmerRoleTitle')}
                    </div>
                    <div className="text-xs text-[#526158] mt-1 leading-snug">
                      {t('farmerRoleDesc')}
                    </div>
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="reg-mobile" className="block text-xs font-medium text-[#526158] mb-1">
                  {t('mobileLabel')} *
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  required
                  value={mobileInput}
                  onChange={(e) => {
                    setMobileInput(e.target.value);
                    setError('');
                  }}
                  placeholder="e.g. 9876543210 or +91 9876543210"
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
                />
                <p className="text-[11px] text-[#718077] mt-1">
                  {mode === 'login'
                    ? t('signInGoogleFirst')
                    : 'One mobile number can only be linked to one account.'}
                </p>
              </div>

              {mode === 'register' && role === 'farmer' && (
                <div>
                  <label htmlFor="reg-location" className="block text-xs font-medium text-[#526158] mb-1">
                    {t('locationLabel')} *
                  </label>
                  <input
                    id="reg-location"
                    type="text"
                    required
                    maxLength={140}
                    value={locationInput}
                    onChange={(e) => {
                      setLocationInput(e.target.value);
                      setUrbanRejection(null);
                      setError('');
                    }}
                    placeholder="e.g. Village Jaypur, Amta Block, Howrah Rural, WB"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCE1D9] rounded-lg text-[#111C16] focus:outline-none focus:border-[#1B6B46]"
                  />
                  <p className="text-[11px] text-[#718077] mt-1">
                    {t('locationHint')}
                  </p>
                </div>
              )}

              {urbanRejection && (
                <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg space-y-2">
                  <div className="flex items-start gap-2 text-xs font-semibold text-[#92400E]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t('urbanRejectedTitle')}</span>
                  </div>
                  <p className="text-xs text-[#92400E] leading-relaxed">{urbanRejection}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setRole('customer');
                      setUrbanRejection(null);
                    }}
                    className="text-xs font-semibold text-[#1B6B46] hover:underline cursor-pointer"
                  >
                    {t('switchToCustomer')}
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3 text-xs text-[#B93815] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg space-y-1.5">
                  <p>{error}</p>
                  {mode === 'register' && error === t('duplicateMobileError') && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                      }}
                      className="font-semibold text-[#1B6B46] hover:underline cursor-pointer"
                    >
                      {t('loginButton')}
                    </button>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-[#DCE1D9] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#526158] hover:bg-[#EFF2EC] rounded-lg cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {mode === 'login' ? t('loginButton') : t('completeRegistration')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
