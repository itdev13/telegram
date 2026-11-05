import { PhoneIcon } from './Icons';

export default function ConnectionTypeSelector({ onSelectBot, onSelectPhone, showBotOption = true, showPhoneOption = true }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-[-0.01em] mb-1">Get Started</h2>
        <p className="text-sm text-slate-500">
          Choose how you'd like to connect Telegram to this location.
        </p>
      </div>

      <div className="stagger grid grid-cols-1 sm:grid-cols-2 gap-4">
        {showBotOption && (
          <button
            onClick={onSelectBot}
            className="group relative flex flex-col items-start gap-4 p-6 bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] hover:ring-tg/30 transition-all text-left"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-tg to-tg-dark flex items-center justify-center shadow-[var(--shadow-glow-tg)]">
                {/* Robot-head bot glyph (matches telegram-v2), white strokes on the blue tile. The
                    shared TelegramIcon has a hardcoded blue fill, so it can't be tinted white. */}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white"
                  stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="8" width="16" height="11" rx="3" />
                  <path d="M12 8V4M9 4h6" />
                  <circle cx="9" cy="13" r="1.1" fill="currentColor" stroke="none" />
                  <circle cx="15" cy="13" r="1.1" fill="currentColor" stroke="none" />
                  <path d="M2 13v2M22 13v2" />
                </svg>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tg-dark bg-tg-light ring-1 ring-tg/15 px-2.5 py-1 rounded-full">
                Recommended
              </span>
            </div>
            <div>
              <div className="font-bold text-slate-900 text-[15px] tracking-[-0.01em] mb-1">Telegram Bot</div>
              <div className="text-[13px] text-slate-500 leading-relaxed">
                Best for customer support and automated replies. Customers message your business bot.
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-tg-dark opacity-0 group-hover:opacity-100 transition-opacity">
              Set up in seconds →
            </div>
          </button>
        )}

        {showPhoneOption && (
          <button
            onClick={onSelectPhone}
            className="group relative flex flex-col items-start gap-4 p-6 bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] hover:ring-tg/30 transition-all text-left"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-11 h-11 rounded-xl bg-tg-light text-tg flex items-center justify-center ring-1 ring-tg/15 group-hover:bg-tg group-hover:text-white transition-colors">
                <PhoneIcon size={22} className="text-tg group-hover:text-white transition-colors" />
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-50 ring-1 ring-slate-200 px-2.5 py-1 rounded-full">
                Personal
              </span>
            </div>
            <div>
              <div className="font-bold text-slate-900 text-[15px] tracking-[-0.01em] mb-1">Phone Number</div>
              <div className="text-[13px] text-slate-500 leading-relaxed">
                Connect your personal Telegram account. Customers message you directly.
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-tg-dark opacity-0 group-hover:opacity-100 transition-opacity">
              Connect now →
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
