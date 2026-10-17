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
    <div className="space-y-6">
      {/* Triggers */}
      <div>
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Triggers</div>
        <div className="space-y-2">
          {TRIGGERS.map((t) => (
            <div key={t.name} className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
              <div className={`w-10 h-10 rounded-xl ${t.color} flex items-center justify-center text-lg shrink-0`}>
                {t.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-gray-900">{t.name}</div>
                <div className="text-xs text-gray-400">{t.summary}</div>
              </div>
              <span className="shrink-0 px-3 py-1 rounded-full text-xs font-bold text-green-600 bg-green-50 border border-green-200">
                TRIGGER
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div>
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Actions</div>
        <div className="space-y-2">
          {ACTIONS.map((a) => (
            <div key={a.name} className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
              <div className={`w-10 h-10 rounded-xl ${a.color} flex items-center justify-center text-lg shrink-0`}>
                {a.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-gray-900">{a.name}</div>
                <div className="text-xs text-gray-400">{a.summary}</div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                {a.price !== 'Free' && (
                  <span className="text-[10px] text-gray-400">{a.price}</span>
                )}
                <span className="px-3 py-1 rounded-full text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200">
                  ACTION
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
