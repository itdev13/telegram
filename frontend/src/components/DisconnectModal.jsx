import { useT } from '../i18n/I18nContext';

export default function DisconnectModal({ title, message, onConfirm, onCancel }) {
  const t = useT();
  return (
    <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl ring-1 ring-slate-200 animate-scale-in">
        <h3 className="text-base font-bold text-slate-900 tracking-[-0.01em] mb-2">{title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed mb-5">{message}</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white ring-1 ring-slate-200 rounded-xl shadow-sm hover:border-tg hover:text-tg-dark transition"
          >
            {t('disconnect.cancel')}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-semibold text-red-600 bg-red-50 ring-1 ring-red-200 rounded-xl hover:bg-red-100 transition"
          >
            {t('disconnect.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
