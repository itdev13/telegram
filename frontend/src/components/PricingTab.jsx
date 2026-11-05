const PRICING_DATA = [
  {
    category: 'Messaging',
    items: [
      { action: 'Inbound message (Telegram → Inbox)', price: 0.01, unit: 'per message' },
      { action: 'Outbound message (Inbox → Telegram)', price: 0.01, unit: 'per message' },
    ],
  },
  {
    category: 'Workflow Actions',
    items: [
      { action: 'Send message to user', price: 0.02, unit: 'per execution' },
      { action: 'Send message with buttons', price: 0.02, unit: 'per execution' },
      { action: 'Send via phone account', price: 0.02, unit: 'per execution' },
      { action: 'Send message to group', price: 0.02, unit: 'per execution' },
      { action: 'Send file to group', price: 0.02, unit: 'per execution' },
      { action: 'Generate invite link', price: 0.02, unit: 'per execution' },
      { action: 'Edit group permissions', price: 0.03, unit: 'per execution' },
      { action: 'Remove from group', price: 0.02, unit: 'per execution' },
      { action: 'React to message', price: 0.01, unit: 'per execution' },
    ],
  },
  {
    category: 'Free Actions',
    items: [
      { action: 'Pin message', price: 0, unit: 'free' },
      { action: 'Edit message', price: 0, unit: 'free' },
      { action: 'Delete message', price: 0, unit: 'free' },
      { action: 'Forward message', price: 0, unit: 'free' },
      { action: 'Answer callback (button tap)', price: 0, unit: 'free' },
    ],
  },
];

export default function PricingTab() {
  return (
    <div className="space-y-5 max-w-3xl mx-auto stagger">
      {/* How billing works */}
      <div className="bg-tg-light ring-1 ring-tg/10 rounded-2xl p-6 animate-fade-up">
        <h3 className="text-[11px] font-semibold text-tg-dark/70 uppercase tracking-wider mb-3">How Billing Works</h3>
        <div className="space-y-2.5 text-xs text-tg-dark leading-relaxed">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 w-5 h-5 rounded-full bg-tg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">1</span>
            <span>Each message synced and workflow action executed is a <strong>metered usage event</strong>.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 w-5 h-5 rounded-full bg-tg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">2</span>
            <span>Charges are deducted from your <strong>in-app wallet</strong> in real-time (pay-as-you-go).</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 w-5 h-5 rounded-full bg-tg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">3</span>
            <span>No monthly subscription — you only pay for what you use. Top up your wallet anytime from the app store.</span>
          </div>
        </div>
      </div>

      {/* Pricing tables */}
      {PRICING_DATA.map((group) => (
        <div key={group.category} className="bg-white ring-1 ring-slate-200/70 rounded-2xl overflow-hidden shadow-[var(--shadow-card)] animate-fade-up">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/70">
            <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{group.category}</h4>
          </div>
          <div className="divide-y divide-slate-100">
            {group.items.map((item) => (
              <div key={item.action} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50/60 transition">
                <span className="text-sm text-slate-700">{item.action}</span>
                {item.price === 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                    Free
                  </span>
                ) : (
                  <span className="text-sm font-bold text-slate-900">
                    ${item.price.toFixed(2)} <span className="text-xs font-normal text-slate-400">{item.unit}</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Cost example */}
      <div className="bg-white ring-1 ring-slate-200/70 rounded-2xl p-6 shadow-[var(--shadow-card)] animate-fade-up">
        <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-3">Cost Example</h4>
        <div className="bg-slate-50 ring-1 ring-slate-200/70 rounded-xl p-4">
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>1,000 inbound messages</span><span className="font-semibold text-slate-900">$10.00</span></div>
            <div className="flex justify-between"><span>1,000 outbound messages</span><span className="font-semibold text-slate-900">$10.00</span></div>
            <div className="flex justify-between"><span>200 workflow actions</span><span className="font-semibold text-slate-900">$4.00</span></div>
            <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-sm text-slate-900">
              <span>Estimated monthly total</span>
              <span className="text-tg-dark">$24.00</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
