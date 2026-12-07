const STYLES = {
  pending: 'bg-[#FFF3D6] text-[#8A5C00]',
  accepted: 'bg-lime-soft text-[#3F6212]',
  rejected: 'bg-danger-soft text-danger',
  cancelled: 'bg-ink/[0.06] text-muted',
  completed: 'bg-ink text-bone',
};

const LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${STYLES[status] || STYLES.cancelled} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {LABELS[status] || status}
    </span>
  );
}
