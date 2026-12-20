import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const holdMs = prefersReduced ? 650 : 1400;
    const fadeMs = prefersReduced ? 100 : 420;

    let unmountTimer: number | undefined;
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
      unmountTimer = window.setTimeout(() => {
        onFinish();
      }, fadeMs);
    }, holdMs);

    return () => {
      window.clearTimeout(exitTimer);
      if (unmountTimer !== undefined) {
        window.clearTimeout(unmountTimer);
      }
    };
  }, [onFinish]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 240);
  };

  return (
    <div
      role="presentation"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#F6F7F4] px-6 py-12 select-none transition-opacity duration-[420ms] ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top spacer to keep icon & wordmark optically centered */}
      <div className="h-6" aria-hidden="true" />

      {/* Center brand mark + app name */}
      <div
        className={`flex flex-col items-center gap-5 transition-transform duration-[420ms] ease-out ${
          exiting ? 'scale-[1.04]' : 'scale-100 px-splash-pop'
        }`}
      >
        <div className="w-24 h-24 rounded-[26px] bg-[#1B6B46] shadow-[0_18px_40px_-14px_rgba(27,107,70,0.45)] flex items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            width="56"
            height="56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Stylized leaf contour */}
            <path
              d="M15 47C15 27 28 15 49 15C49 36 37 49 17 49L15 47Z"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Rising exact price trend line */}
            <path
              d="M18 46L30 34L36 38L46 22"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M39 22H46V29"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="text-center px-splash-rise">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111C16]">
            Pricexact
          </h1>
        </div>
      </div>

      {/* Bottom tagline (Instagram/Facebook launch screen cadence) */}
      <div className="text-center px-splash-rise">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#526158]">
          Agricultural Market Prices
        </p>
      </div>
    </div>
  );
}
