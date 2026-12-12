'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, Edit3, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { GenerateContentPayload, GenerateContentResponse } from '@/types';
import { GenerateForm } from '@/components/GenerateForm';
import { StatusBadge } from '@/components/StatusBadge';

export default function GeneratePage() {
  const queryClient = useQueryClient();
  const [lastPayload, setLastPayload] = useState<GenerateContentPayload | null>(
    null,
  );
  const [result, setResult] = useState<GenerateContentResponse | null>(null);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState('');

  const generateMutation = useMutation({
    mutationFn: (payload: GenerateContentPayload) =>
      apiFetch<GenerateContentResponse>('/api/content/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data, variables) => {
      setLastPayload(variables);
      setResult(data);
      setEditCaption(data.content.caption);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success('Content generated');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Generation failed');
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: () =>
      apiFetch<GenerateContentResponse>('/api/content/regenerate', {
        method: 'POST',
        body: JSON.stringify({
          ...lastPayload,
          previousOutput: result?.content,
        }),
      }),
    onSuccess: (data) => {
      setResult(data);
      setEditCaption(data.content.caption);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success('New variation generated');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Regeneration failed');
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (action: 'approve' | 'reject' | 'edit') => {
      if (!result) return;
      const body =
        action === 'edit' ? JSON.stringify({ caption: editCaption }) : '{}';
      return apiFetch(`/api/content/${result.draftId}/${action}`, {
        method: 'PATCH',
        body,
      });
    },
    onSuccess: (_data, action) => {
      if (!result) return;
      const nextStatus =
        action === 'approve'
          ? 'APPROVED'
          : action === 'reject'
            ? 'REJECTED'
            : 'PENDING_APPROVAL';
      setResult({
        ...result,
        status: nextStatus,
        content:
          action === 'edit'
            ? { ...result.content, caption: editCaption }
            : result.content,
      });
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['content-history', result.draftId] });
      toast.success(`Draft ${action}d`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Content Generator</h1>
        <p className="mt-1 text-sm text-slate-400">
          Generate platform-tailored social posts with automated claim checks.
        </p>
      </div>

      <GenerateForm
        onSubmit={(payload) => generateMutation.mutate(payload)}
        isLoading={generateMutation.isPending}
      />

      {result && (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Generated Draft</h2>
            <StatusBadge status={result.status} />
          </div>

          {result.flagged && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold">Flagged Content Warning</p>
                <ul className="mt-1 list-disc pl-4 text-xs text-amber-300">
                  {result.flaggedReasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {editing ? (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-sm text-white outline-none focus:border-indigo-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => actionMutation.mutate('edit')}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Save Edit
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <p className="whitespace-pre-wrap text-slate-200">
                {result.content.caption}
              </p>
              <p className="font-medium text-indigo-300">{result.content.cta}</p>
              <div className="flex flex-wrap gap-1.5">
                {result.content.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit
            </button>
            <button
              type="button"
              onClick={() => regenerateMutation.mutate()}
              disabled={regenerateMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Regenerate
            </button>
            <button
              type="button"
              onClick={() => actionMutation.mutate('approve')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Check className="h-3.5 w-3.5" /> Approve
            </button>
            <button
              type="button"
              onClick={() => actionMutation.mutate('reject')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
            >
              <X className="h-3.5 w-3.5" /> Reject
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
