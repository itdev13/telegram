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
                {/* White paper-plane glyph (currentColor) — the shared TelegramIcon has a hardcoded
                    blue fill, which would render blue-on-blue and look washed out on this tile. */}
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] text-white" fill="currentColor">
                  <path d="M21.94 4.3a1 1 0 0 0-1.06-.14L3.4 11.3c-.86.37-.8 1.62.09 1.9l4.3 1.37 1.63 5.02a1 1 0 0 0 1.7.37l2.3-2.43 4.37 3.2a1 1 0 0 0 1.57-.62l2.9-14.3a1 1 0 0 0-.32-.98ZM9.5 14.1l8.1-5.9-6.5 6.9a1 1 0 0 0-.26.5l-.33 1.9-1-3.4Z"/>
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
