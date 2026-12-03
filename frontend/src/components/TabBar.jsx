/**
 * Shared pill-style tab bar used by both the connected dashboard and the
 * disconnected Get-Started view, so the tabs (Connections / How it works /
 * Automations / Pricing / Support) are always present and look identical in every state.
 */
import { useT } from '../i18n/I18nContext';

export const APP_TABS = [
  { id: 'connections', key: 'tabs.connections' },
  { id: 'howto', key: 'tabs.howItWorks' },
  { id: 'workflows', key: 'tabs.automations' },
  { id: 'pricing', key: 'tabs.pricing' },
  { id: 'support', key: 'tabs.support', icon: '🆘' },
];

export default function TabBar({ activeTab, onChange }) {
  const t = useT();
  return (
    <div className="flex gap-1 p-1 bg-slate-100/80 rounded-xl ring-1 ring-slate-200/60">
      {APP_TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`flex-1 px-4 py-2 text-[13.5px] font-semibold rounded-lg transition-all ${
            activeTab === tab.id
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          {tab.icon ? `${tab.icon} ` : ''}{t(tab.key)}
        </button>
      ))}
    </div>
  );
}
