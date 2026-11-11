import { useT } from '../i18n/I18nContext';

const TRIGGERS = [
  { nameKey: 'workflows.trigNewMessageName', summaryKey: 'workflows.trigNewMessageSummary', icon: '💬', color: 'bg-blue-50' },
  { nameKey: 'workflows.trigNewSubscriberName', summaryKey: 'workflows.trigNewSubscriberSummary', icon: '👤', color: 'bg-purple-50' },
  { nameKey: 'workflows.trigBotCommandName', summaryKey: 'workflows.trigBotCommandSummary', icon: '🤖', color: 'bg-red-50' },
  { nameKey: 'workflows.trigMediaReceivedName', summaryKey: 'workflows.trigMediaReceivedSummary', icon: '📎', color: 'bg-amber-50' },
  { nameKey: 'workflows.trigContactReactivatedName', summaryKey: 'workflows.trigContactReactivatedSummary', icon: '🔄', color: 'bg-green-50' },
  { nameKey: 'workflows.trigMessageFailedName', summaryKey: 'workflows.trigMessageFailedSummary', icon: '⚠️', color: 'bg-red-50' },
  { nameKey: 'workflows.trigButtonClickedName', summaryKey: 'workflows.trigButtonClickedSummary', icon: '🔘', color: 'bg-indigo-50' },
  { nameKey: 'workflows.trigMessageEditedName', summaryKey: 'workflows.trigMessageEditedSummary', icon: '✏️', color: 'bg-yellow-50' },
  { nameKey: 'workflows.trigMemberJoinedName', summaryKey: 'workflows.trigMemberJoinedSummary', icon: '➕', color: 'bg-green-50' },
  { nameKey: 'workflows.trigMemberLeftName', summaryKey: 'workflows.trigMemberLeftSummary', icon: '➖', color: 'bg-gray-50' },
  { nameKey: 'workflows.trigBotBlockedName', summaryKey: 'workflows.trigBotBlockedSummary', icon: '🚫', color: 'bg-red-50' },
  { nameKey: 'workflows.trigBotUnblockedName', summaryKey: 'workflows.trigBotUnblockedSummary', icon: '✅', color: 'bg-green-50' },
];

const ACTIONS = [
  { nameKey: 'workflows.actSendMessageName', summaryKey: 'workflows.actSendMessageSummary', icon: '📤', color: 'bg-blue-50', price: '$0.02' },
  { nameKey: 'workflows.actSendButtonsName', summaryKey: 'workflows.actSendButtonsSummary', icon: '🔘', color: 'bg-indigo-50', price: '$0.02' },
  { nameKey: 'workflows.actSendPhoneName', summaryKey: 'workflows.actSendPhoneSummary', icon: '📱', color: 'bg-teal-50', price: '$0.02' },
  { nameKey: 'workflows.actSendGroupName', summaryKey: 'workflows.actSendGroupSummary', icon: '👥', color: 'bg-sky-50', price: '$0.02' },
  { nameKey: 'workflows.actReactName', summaryKey: 'workflows.actReactSummary', icon: '😀', color: 'bg-amber-50', price: '$0.01' },
  { nameKey: 'workflows.actForwardName', summaryKey: 'workflows.actForwardSummary', icon: '↗️', color: 'bg-gray-50', price: 'Free' },
  { nameKey: 'workflows.actPinName', summaryKey: 'workflows.actPinSummary', icon: '📌', color: 'bg-orange-50', price: 'Free' },
  { nameKey: 'workflows.actEditName', summaryKey: 'workflows.actEditSummary', icon: '✏️', color: 'bg-yellow-50', price: 'Free' },
  { nameKey: 'workflows.actDeleteName', summaryKey: 'workflows.actDeleteSummary', icon: '🗑️', color: 'bg-red-50', price: 'Free' },
  { nameKey: 'workflows.actInviteLinkName', summaryKey: 'workflows.actInviteLinkSummary', icon: '🔗', color: 'bg-violet-50', price: '$0.02' },
  { nameKey: 'workflows.actEditPermissionsName', summaryKey: 'workflows.actEditPermissionsSummary', icon: '🛡️', color: 'bg-emerald-50', price: '$0.03' },
  { nameKey: 'workflows.actRemoveGroupName', summaryKey: 'workflows.actRemoveGroupSummary', icon: '🚪', color: 'bg-rose-50', price: '$0.02' },
  { nameKey: 'workflows.actAnswerCallbackName', summaryKey: 'workflows.actAnswerCallbackSummary', icon: '☑️', color: 'bg-cyan-50', price: 'Free' },
];

export default function WorkflowsTab() {
  const t = useT();
  return (
    <div className="space-y-8">
      {/* Triggers */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{t('workflows.triggers')}</h3>
          <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 rounded-full px-2 py-0.5">{TRIGGERS.length}</span>
          <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
        </div>
        <div className="stagger grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TRIGGERS.map((tr) => (
            <div key={tr.nameKey} className="group animate-fade-up flex items-start gap-3 bg-white rounded-2xl p-4 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:ring-emerald-200 transition-all">
              <div className={`w-10 h-10 rounded-xl ${tr.color} ring-1 ring-slate-100 flex items-center justify-center text-lg shrink-0`}>
                {tr.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 truncate">{t(tr.nameKey)}</div>
                  <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">{t(tr.summaryKey)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{t('workflows.actions')}</h3>
          <span className="inline-flex items-center text-xs font-semibold text-tg-dark bg-tg-light ring-1 ring-tg/15 rounded-full px-2 py-0.5">{ACTIONS.length}</span>
          <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
        </div>
        <div className="stagger grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACTIONS.map((a) => (
            <div key={a.nameKey} className="group animate-fade-up flex items-start gap-3 bg-white rounded-2xl p-4 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:ring-tg/30 transition-all">
              <div className={`w-10 h-10 rounded-xl ${a.color} ring-1 ring-slate-100 flex items-center justify-center text-lg shrink-0`}>
                {a.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 truncate">{t(a.nameKey)}</div>
                  <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ring-1 ${a.price === 'Free' ? 'text-emerald-700 bg-emerald-50 ring-emerald-200' : 'text-slate-500 bg-slate-50 ring-slate-200'}`}>
                    {a.price === 'Free' ? t('workflows.free') : a.price}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">{t(a.summaryKey)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
