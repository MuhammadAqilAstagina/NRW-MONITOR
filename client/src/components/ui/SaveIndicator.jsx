const STATUS_STYLES = {
  idle: { bg: 'bg-gray-100', text: 'text-gray-500', dot: 'bg-gray-400' },
  dirty: { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-400' },
  saving: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-400 animate-pulse' },
  saved: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-400' },
};

const STATUS_LABELS = {
  idle: '',
  dirty: 'Unsaved changes',
  saving: 'Saving...',
  saved: 'Saved',
};

export default function SaveIndicator({ status = 'idle' }) {
  if (status === 'idle') return null;
  const style = STATUS_STYLES[status] || STATUS_STYLES.idle;

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium ${style.bg} ${style.text}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      <span>{STATUS_LABELS[status]}</span>
    </div>
  );
}
