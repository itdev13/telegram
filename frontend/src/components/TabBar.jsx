/**
 * Shared pill-style tab bar used by both the connected dashboard and the
 * disconnected Get-Started view, so the four tabs (Connections / Automations /
 * Pricing / Support) are always present and look identical in every state.
 */
export const APP_TABS = [
  { id: 'connections', label: 'Connections' },
  { id: 'workflows', label: 'Automations' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'support', label: '🆘 Support' },
];

export default function TabBar({ activeTab, onChange }) {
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
          {tab.label}
        </button>
      ))}
    </div>
  );
}
