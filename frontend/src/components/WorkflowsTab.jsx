const TRIGGERS = [
  { name: 'New Message Received', summary: 'Any message from bot or phone contact.', icon: '💬', color: 'bg-blue-50' },
  { name: 'New Subscriber', summary: 'First-time contact on bot or phone.', icon: '👤', color: 'bg-purple-50' },
  { name: 'Bot Command', summary: 'User sends /start, /help, or custom commands.', icon: '🤖', color: 'bg-red-50' },
  { name: 'Media Received', summary: 'Photo, video, or document via bot or phone.', icon: '📎', color: 'bg-amber-50' },
  { name: 'Contact Reactivated', summary: 'Contact replies after 7+ days of silence.', icon: '🔄', color: 'bg-green-50' },
  { name: 'Message Failed', summary: 'Outbound message could not be delivered.', icon: '⚠️', color: 'bg-red-50' },
  { name: 'Button Clicked', summary: 'Contact taps an inline keyboard button.', icon: '🔘', color: 'bg-indigo-50' },
  { name: 'Message Edited', summary: 'Contact edits a message they sent.', icon: '✏️', color: 'bg-yellow-50' },
  { name: 'Member Joined', summary: 'Someone joins a group your bot admins.', icon: '➕', color: 'bg-green-50' },
  { name: 'Member Left', summary: 'Someone leaves or is removed from a group.', icon: '➖', color: 'bg-gray-50' },
  { name: 'Bot Blocked', summary: 'A contact blocks your bot.', icon: '🚫', color: 'bg-red-50' },
  { name: 'Bot Unblocked', summary: 'A contact unblocks or restarts your bot.', icon: '✅', color: 'bg-green-50' },
];

const ACTIONS = [
  { name: 'Send Message', summary: 'Send text to a contact via bot.', icon: '📤', color: 'bg-blue-50', price: '$0.02' },
  { name: 'Send with Buttons', summary: 'Send message with inline keyboard buttons.', icon: '🔘', color: 'bg-indigo-50', price: '$0.02' },
  { name: 'Send via Phone', summary: 'Send message using your phone account.', icon: '📱', color: 'bg-teal-50', price: '$0.02' },
  { name: 'Send to Group', summary: 'Send text or file to a Telegram group.', icon: '👥', color: 'bg-sky-50', price: '$0.02' },
  { name: 'React with Emoji', summary: 'Add emoji reaction to any message.', icon: '😀', color: 'bg-amber-50', price: '$0.01' },
  { name: 'Forward Message', summary: 'Forward a message to another chat.', icon: '↗️', color: 'bg-gray-50', price: 'Free' },
  { name: 'Pin Message', summary: 'Pin a message in a chat or group.', icon: '📌', color: 'bg-orange-50', price: 'Free' },
  { name: 'Edit Message', summary: 'Edit a previously sent bot message.', icon: '✏️', color: 'bg-yellow-50', price: 'Free' },
  { name: 'Delete Message', summary: 'Delete a message from any chat.', icon: '🗑️', color: 'bg-red-50', price: 'Free' },
  { name: 'Generate Invite Link', summary: 'Create invite link for group or channel.', icon: '🔗', color: 'bg-violet-50', price: '$0.02' },
  { name: 'Edit Group Permissions', summary: 'Update default permissions for a group.', icon: '🛡️', color: 'bg-emerald-50', price: '$0.03' },
  { name: 'Remove from Group', summary: 'Kick a member from a Telegram group.', icon: '🚪', color: 'bg-rose-50', price: '$0.02' },
  { name: 'Answer Callback', summary: 'Acknowledge an inline-button tap.', icon: '☑️', color: 'bg-cyan-50', price: 'Free' },
];

export default function WorkflowsTab() {
  return (
    <div className="space-y-8">
      {/* Triggers */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Triggers</h3>
          <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 rounded-full px-2 py-0.5">{TRIGGERS.length}</span>
          <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
        </div>
        <div className="stagger grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TRIGGERS.map((t) => (
            <div key={t.name} className="group animate-fade-up flex items-start gap-3 bg-white rounded-2xl p-4 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:ring-emerald-200 transition-all">
              <div className={`w-10 h-10 rounded-xl ${t.color} ring-1 ring-slate-100 flex items-center justify-center text-lg shrink-0`}>
                {t.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 truncate">{t.name}</div>
                  <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">{t.summary}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Actions</h3>
          <span className="inline-flex items-center text-xs font-semibold text-tg-dark bg-tg-light ring-1 ring-tg/15 rounded-full px-2 py-0.5">{ACTIONS.length}</span>
          <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
        </div>
        <div className="stagger grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACTIONS.map((a) => (
            <div key={a.name} className="group animate-fade-up flex items-start gap-3 bg-white rounded-2xl p-4 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:ring-tg/30 transition-all">
              <div className={`w-10 h-10 rounded-xl ${a.color} ring-1 ring-slate-100 flex items-center justify-center text-lg shrink-0`}>
                {a.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 truncate">{a.name}</div>
                  <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ring-1 ${a.price === 'Free' ? 'text-emerald-700 bg-emerald-50 ring-emerald-200' : 'text-slate-500 bg-slate-50 ring-slate-200'}`}>
                    {a.price}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">{a.summary}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
