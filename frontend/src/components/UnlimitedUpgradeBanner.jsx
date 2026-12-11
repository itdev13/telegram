/**
 * Top banner shown inside the v1 Telegram app promoting our new "Telegram Unlimited" app —
 * unlimited messaging on a flat monthly plan (no pay-as-you-go wallet). Dismissible per
 * browser via localStorage so it isn't naggy.
 */
import { useState } from 'react';
import { useT } from '../i18n/I18nContext';

// The Telegram Unlimited app id on the marketplace.
const UNLIMITED_APP_ID = '6ade1ee4da6630d0a9287b22';
// Public marketplace listing — fallback when we don't know the user's CRM domain.
const UNLIMITED_URL = `https://marketplace.gohighlevel.com/integration/${UNLIMITED_APP_ID}`;

// Build the link to open Unlimited. Prefer an in-CRM deep link on the user's OWN domain
// (so they land on the app inside their account, not the public marketplace page). We only
// have the CRM origin when SSO captured it from the iframe's parent; otherwise fall back to
// the marketplace URL.
function buildUnlimitedUrl(crmOrigin, locationId) {
  if (crmOrigin && locationId) {
    return `${crmOrigin}/v2/location/${locationId}/integration/${UNLIMITED_APP_ID}`;
  }
  return UNLIMITED_URL;
}

const DISMISS_KEY = 'tg_unlimited_banner_dismissed';

// Locations that should never see the upgrade banner (e.g. already on Unlimited, or opted out).
const HIDDEN_LOCATIONS = new Set([
  'hhAQsBdPgA4llDZTaJNi',
]);

// Small feature pills shown under the headline (translation keys).
const FEATURE_KEYS = ['unlimited.feat1', 'unlimited.feat2', 'unlimited.feat3'];

function PlaneIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M21.73 3.27a1 1 0 0 0-1.05-.23L3.4 9.46c-.9.33-.86 1.62.06 1.9l4.52 1.36 1.7 5.28c.26.8 1.3.98 1.82.32l2.3-2.93 4.52 3.3c.6.44 1.46.11 1.62-.62l3.02-13.9a1 1 0 0 0-.3-.9ZM9.7 13.2l8.1-6.5-6.33 7.2a1 1 0 0 0-.25.5l-.38 2.2-1.15-3.1Z" />
    </svg>
  );
}

export default function UnlimitedUpgradeBanner({ locationId, crmOrigin }) {
  const t = useT();
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (locationId && HIDDEN_LOCATIONS.has(locationId)) return null;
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
    <div className="relative overflow-hidden rounded-2xl mb-6 ring-1 ring-white/10 shadow-[0_18px_44px_-18px_rgba(10,61,98,0.75)]">
      <style>{`
        @keyframes tgSheen { 0% { transform: translateX(-120%) skewX(-15deg); } 60%,100% { transform: translateX(260%) skewX(-15deg); } }
        @keyframes tgFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
      `}</style>

      {/* Base gradient */}
      <div className="absolute inset-0 bg-[linear-gradient(110deg,#0a3d62_0%,#135f8c_42%,#1c93cf_72%,#28a9e0_100%)]" />

      {/* Decorative glows */}
      <div className="pointer-events-none absolute -top-16 right-10 w-52 h-52 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 w-52 h-52 rounded-full bg-cyan-300/15 blur-3xl" />
      {/* Grid texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      {/* Moving sheen */}
      <div className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-white/15 blur-md" style={{ animation: 'tgSheen 5.5s ease-in-out infinite' }} />

      <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5 sm:pr-16">
        {/* Icon */}
        <div
          className="flex-shrink-0 w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur-sm flex items-center justify-center shadow-inner"
          style={{ animation: 'tgFloat 4s ease-in-out infinite' }}
        >
          <PlaneIcon className="w-6 h-6 text-white drop-shadow" />
        </div>

        {/* Copy */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-white font-bold text-[16px] leading-tight tracking-[-0.01em]">
              {t('unlimited.headline')}
            </h3>
            <span className="inline-flex items-center bg-white text-[#0a3d62] text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm">
              {t('unlimited.new')}
            </span>
          </div>
          <p className="text-white/85 text-[13px] leading-relaxed mt-1 max-w-xl">
            {t('unlimited.desc')}
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            {FEATURE_KEYS.map((fk) => (
              <span
                key={fk}
                className="inline-flex items-center gap-1 bg-white/12 text-white/95 text-[11px] font-medium px-2.5 py-1 rounded-full ring-1 ring-white/15"
              >
                <svg className="w-3 h-3 text-cyan-200" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {t(fk)}
              </span>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="flex-shrink-0">
          <a
            href={buildUnlimitedUrl(crmOrigin, locationId)}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative inline-flex items-center gap-1.5 bg-white text-[#0a5a86] text-sm font-bold px-5 py-2.5 rounded-xl shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35)] hover:shadow-[0_10px_26px_-6px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 transition-all"
          >
            Go for it
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={2.75} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>

      {/* Dismiss */}
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/15 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
