import { PostStatus } from '@/types';

const STATUS_STYLES: Record<PostStatus, string> = {
  DRAFT: 'bg-slate-800 text-slate-300 border-slate-700',
  PENDING_APPROVAL: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  APPROVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  QUEUED: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  SCHEDULED: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  PROCESSING: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  PUBLISHED: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  FAILED: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export function StatusBadge({ status }: { status: PostStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${STATUS_STYLES[status]}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
