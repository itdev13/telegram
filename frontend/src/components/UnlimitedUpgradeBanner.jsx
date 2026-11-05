/**
 * Top banner shown inside the v1 Telegram app promoting our new "Telegram Unlimited" app —
 * unlimited messaging on a flat monthly plan (no pay-as-you-go wallet). Dismissible per
 * browser via localStorage so it isn't naggy.
 */
import { useState } from 'react';

// TODO: replace with the live Telegram Unlimited marketplace listing URL.
const UNLIMITED_URL = 'https://marketplace.gohighlevel.com/';

const DISMISS_KEY = 'tg_unlimited_banner_dismissed';

export default function UnlimitedUpgradeBanner() {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (hidden) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
    setHidden(true);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0a3d62] via-[#1784b8] to-[#229ED9] shadow-[0_10px_34px_-10px_rgba(34,158,217,0.6)] mb-6">
      {/* decorative glow */}
      <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-8 w-40 h-40 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 p-5 sm:pr-14">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm flex items-center justify-center flex-shrink-0 text-xl">
            🚀
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white font-bold text-[15px] leading-tight">
                Introducing Telegram Unlimited
              </h3>
              <span className="inline-flex items-center bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ring-1 ring-white/30">
                New
              </span>
            </div>
            <p className="text-white/90 text-[13px] leading-relaxed mt-1">
              Send <b className="font-bold text-white">unlimited messages</b> on a flat monthly
              plan — no per-message wallet, multiple bots &amp; phone numbers, with a 3-day free
              trial. Go unlimited.
            </p>
          </div>
        </div>

        <div className="flex-shrink-0">
          <a
            href={UNLIMITED_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 bg-white hover:bg-blue-50 text-[#1784b8] text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-colors"
          >
            Go for it
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>

      {/* dismiss */}
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
