/**
 * Cross-promo banners for our other GHL marketplace apps, shown inside the Telegram app.
 * Mirrors the convoVault Dashboard cross-promo pattern. ExportKit (left) + HelmDesk (right),
 * side by side on md+, stacked on mobile.
 */
export default function CrossPromoBanner() {
  return (
    <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* ExportKit (ConvoVault) — Export/Import all your GHL data.
          Marketplace app id: (ExportKit / ConvoVault) */}
      <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 rounded-xl px-5 py-4 flex flex-col shadow-md">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            {/* Download / export icon */}
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-white font-semibold text-sm">📦 ExportKit — export &amp; import all your data</p>
              <span className="hidden sm:inline-flex items-center bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/30">
                Pay as you go
              </span>
            </div>
            <p className="text-blue-50 text-xs mt-0.5">
              Export or import Messages, Notes, Tasks, Opportunities, Forms, Links, Voice AI &amp; more to CSV/JSON — then move or back up your data in a few clicks.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 mt-3">
          <a
            href="https://marketplace.gohighlevel.com/integration/6818ef1ebc3c9d08b1b0a9e2"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-blue-50 text-blue-700 text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            Install now
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>

      {/* HelmDesk — Support Ticket System & Helpdesk.
          Marketplace app id: 6a42b01a904c53a589aae692 */}
      <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 rounded-xl px-5 py-4 flex flex-col shadow-md">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            {/* Ticket icon */}
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-white font-semibold text-sm">🎧 HelmDesk — white-label helpdesk &amp; support tickets</p>
              <span className="hidden sm:inline-flex items-center bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/30">
                White-label
              </span>
            </div>
            <p className="text-violet-50 text-xs mt-0.5">
              Turn every inbound SMS, Email, WhatsApp, Live Chat, FB &amp; IG message into a tracked support ticket — SLA countdowns, Kanban board, routing, and a fully branded client portal. Resell it as your own.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 mt-3">
          <a
            href="https://marketplace.gohighlevel.com/integration/6a42b01a904c53a589aae692"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-violet-50 text-purple-700 text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            Install now
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
