import { TelegramIcon } from './Icons';
import { IS_DEV } from '../api';

export default function Header({ botConnected, phoneConnected }) {
  const anyConnected = botConnected || phoneConnected;

  return (
    <>
      {IS_DEV && (
        <div className="flex items-center gap-2 px-3.5 py-2 bg-orange-50 border border-orange-300 rounded-lg text-xs text-orange-800 mb-5">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
          <span><strong>Dev Mode</strong> — SSO is mocked. API calls are simulated.</span>
        </div>
      )}
      <div className="flex items-start justify-between mb-7 gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-[#e8f6fd] to-[#d2ecfa] ring-1 ring-[#229ED9]/15 shadow-[var(--shadow-glow-tg)] flex items-center justify-center shrink-0">
            <TelegramIcon size={30} />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-slate-900 tracking-[-0.02em] leading-tight">
              Telegram Messaging Connector
            </h1>
            <p className="text-[13.5px] text-slate-500 mt-0.5">
              TeleSync · Two-way Telegram messaging for your inbox
            </p>
            <a
              href="https://telegram.vaultsuite.store/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-tg-dark hover:text-tg mt-1.5 transition-colors"
            >
              Visit website &amp; learn more
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </div>
        {anyConnected && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[13px] font-semibold ring-1 ring-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse-dot" />
            Connected
          </div>
        )}
      </div>
    </>
  );
}
