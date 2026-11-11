import { TelegramIcon } from './Icons';
import { IS_DEV } from '../api';
import { useT } from '../i18n/I18nContext';
import LanguageSelector from './LanguageSelector';

export default function Header({ botConnected, phoneConnected }) {
  const anyConnected = botConnected || phoneConnected;
  const t = useT();

  return (
    <>
      {IS_DEV && (
        <div className="flex items-center gap-2 px-3.5 py-2 bg-orange-50 border border-orange-300 rounded-lg text-xs text-orange-800 mb-5">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
          <span><strong>{t('header.devMode')}</strong> — {t('header.devModeDesc')}</span>
        </div>
      )}
      {/* Language selector, pinned to the top-right of the page. */}
      <div className="flex justify-end mb-3">
        <LanguageSelector />
      </div>
      <div className="flex items-start justify-between mb-7 gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          {/* Branded app tile: Telegram-blue gradient, paper-plane glyph, glow + top shine */}
          <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-tg to-tg-dark flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)] overflow-hidden">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-white/20" />
            <svg viewBox="0 0 24 24" className="relative w-8 h-8 text-white drop-shadow-sm" fill="currentColor">
              <path d="M21.94 4.3a1 1 0 0 0-1.06-.14L3.4 11.3c-.86.37-.8 1.62.09 1.9l4.3 1.37 1.63 5.02a1 1 0 0 0 1.7.37l2.3-2.43 4.37 3.2a1 1 0 0 0 1.57-.62l2.9-14.3a1 1 0 0 0-.32-.98ZM9.5 14.1l8.1-5.9-6.5 6.9a1 1 0 0 0-.26.5l-.33 1.9-1-3.4Z"/>
            </svg>
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-tg-dark bg-tg-light ring-1 ring-tg/15 px-2 py-0.5 rounded-md mb-1.5">
              <TelegramIcon size={12} />
              TeleSync
            </div>
            <h1 className="text-[23px] font-extrabold text-slate-900 tracking-[-0.025em] leading-[1.1]">
              Telegram Messaging Connector
            </h1>
            <p className="text-[13.5px] text-slate-500 mt-1">
              {t('header.subtitle')}
            </p>
            <a
              href="https://telegram.vaultsuite.store/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-tg-dark hover:text-tg mt-2 transition-colors"
            >
              {t('header.visitSite')}
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </div>
        {anyConnected && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[13px] font-semibold ring-1 ring-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse-dot" />
            {t('header.connected')}
          </div>
        )}
      </div>
    </>
  );
}
