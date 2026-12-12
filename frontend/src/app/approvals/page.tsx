'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Edit3, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { ContentDraft } from '@/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PlatformBadge } from '@/components/PlatformBadge';

export default function ApprovalsPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const { data: drafts = [], isLoading } = useQuery({
    queryKey: ['drafts', 'PENDING_APPROVAL'],
    queryFn: () =>
      apiFetch<ContentDraft[]>('/api/content?status=PENDING_APPROVAL'),
  });

  const actionMutation = useMutation({
    mutationFn: ({
      id,
      action,
      caption,
    }: {
      id: string;
      action: 'approve' | 'reject' | 'edit';
      caption?: string;
    }) =>
      apiFetch(`/api/content/${id}/${action}`, {
        method: 'PATCH',
        body: JSON.stringify(action === 'edit' ? { caption } : {}),
      }),
    onSuccess: (_data, vars) => {
      toast.success(`Draft ${vars.action}d`);
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['content-history', vars.id] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Pending Approvals</h1>
        <p className="mt-1 text-sm text-slate-400">
          Review, edit, approve, or reject drafts before scheduling.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-400">Loading drafts...</p>
      ) : drafts.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
          No drafts pending approval.
        </div>
      ) : (
        <div className="space-y-4">
          {drafts.map((draft) => (
            <div
              key={draft.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <PlatformBadge platform={draft.platform} />
                <StatusBadge status={draft.status} />
              </div>

              {editingId === draft.id ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-sm text-white outline-none focus:border-indigo-500"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        actionMutation.mutate({
                          id: draft.id,
                          action: 'edit',
                          caption: editText,
                        })
                      }
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm text-slate-200">
                  {draft.caption}
                </p>
              )}

              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(draft.id);
                    setEditText(draft.caption);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    actionMutation.mutate({ id: draft.id, action: 'approve' })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() =>
                    actionMutation.mutate({ id: draft.id, action: 'reject' })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
