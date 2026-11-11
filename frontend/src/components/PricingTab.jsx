import { useT } from '../i18n/I18nContext';

const PRICING_DATA = [
  {
    categoryKey: 'pricing.catMessaging',
    items: [
      { actionKey: 'pricing.actInbound', price: 0.01, unitKey: 'pricing.unitPerMessage' },
      { actionKey: 'pricing.actOutbound', price: 0.01, unitKey: 'pricing.unitPerMessage' },
    ],
  },
  {
    categoryKey: 'pricing.catWorkflowActions',
    items: [
      { actionKey: 'pricing.actSendMessage', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actSendButtons', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actSendPhone', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actSendGroup', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actSendFileGroup', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actInviteLink', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actEditPermissions', price: 0.03, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actRemoveGroup', price: 0.02, unitKey: 'pricing.unitPerExecution' },
      { actionKey: 'pricing.actReact', price: 0.01, unitKey: 'pricing.unitPerExecution' },
    ],
  },
  {
    categoryKey: 'pricing.catFreeActions',
    items: [
      { actionKey: 'pricing.actPin', price: 0, unitKey: 'pricing.unitFree' },
      { actionKey: 'pricing.actEdit', price: 0, unitKey: 'pricing.unitFree' },
      { actionKey: 'pricing.actDelete', price: 0, unitKey: 'pricing.unitFree' },
      { actionKey: 'pricing.actForward', price: 0, unitKey: 'pricing.unitFree' },
      { actionKey: 'pricing.actAnswerCallback', price: 0, unitKey: 'pricing.unitFree' },
    ],
  },
];

export default function PricingTab() {
  const t = useT();
  return (
    <div className="space-y-5 max-w-3xl mx-auto stagger">
      {/* How billing works */}
      <div className="bg-tg-light ring-1 ring-tg/10 rounded-2xl p-6 animate-fade-up">
        <h3 className="text-[11px] font-semibold text-tg-dark/70 uppercase tracking-wider mb-3">{t('pricing.howBillingWorks')}</h3>
        <div className="space-y-2.5 text-xs text-tg-dark leading-relaxed">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 w-5 h-5 rounded-full bg-tg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">1</span>
            <span>{t('pricing.billingStep1')}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 w-5 h-5 rounded-full bg-tg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">2</span>
            <span>{t('pricing.billingStep2')}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 w-5 h-5 rounded-full bg-tg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">3</span>
            <span>{t('pricing.billingStep3')}</span>
          </div>
        </div>
      </div>

      {/* Pricing tables */}
      {PRICING_DATA.map((group) => (
        <div key={group.categoryKey} className="bg-white ring-1 ring-slate-200/70 rounded-2xl overflow-hidden shadow-[var(--shadow-card)] animate-fade-up">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/70">
            <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{t(group.categoryKey)}</h4>
          </div>
          <div className="divide-y divide-slate-100">
            {group.items.map((item) => (
              <div key={item.actionKey} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50/60 transition">
                <span className="text-sm text-slate-700">{t(item.actionKey)}</span>
                {item.price === 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                    {t('pricing.free')}
                  </span>
                ) : (
                  <span className="text-sm font-bold text-slate-900">
                    ${item.price.toFixed(2)} <span className="text-xs font-normal text-slate-400">{t(item.unitKey)}</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Cost example */}
      <div className="bg-white ring-1 ring-slate-200/70 rounded-2xl p-6 shadow-[var(--shadow-card)] animate-fade-up">
        <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-3">{t('pricing.costExample')}</h4>
        <div className="bg-slate-50 ring-1 ring-slate-200/70 rounded-xl p-4">
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>{t('pricing.example1000Inbound')}</span><span className="font-semibold text-slate-900">$10.00</span></div>
            <div className="flex justify-between"><span>{t('pricing.example1000Outbound')}</span><span className="font-semibold text-slate-900">$10.00</span></div>
            <div className="flex justify-between"><span>{t('pricing.example200Actions')}</span><span className="font-semibold text-slate-900">$4.00</span></div>
            <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-sm text-slate-900">
              <span>{t('pricing.estimatedMonthlyTotal')}</span>
              <span className="text-tg-dark">$24.00</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
