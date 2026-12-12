'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { ContentDraft, Platform, Post } from '@/types';

export default function SchedulerPage() {
  const router = useRouter();
  const [contentDraftId, setContentDraftId] = useState('');
  const [platform, setPlatform] = useState<Platform>('INSTAGRAM');
  const [mode, setMode] = useState<'immediate' | 'scheduled'>('immediate');
  const [scheduledAt, setScheduledAt] = useState('');

  const { data: approvedDrafts = [] } = useQuery({
    queryKey: ['drafts', 'APPROVED'],
    queryFn: () => apiFetch<ContentDraft[]>('/api/content?status=APPROVED'),
  });

  const scheduleMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ post: Post }>('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          contentDraftId,
          platform,
          scheduledAt:
            mode === 'scheduled' && scheduledAt
              ? new Date(scheduledAt).toISOString()
              : null,
        }),
      }),
    onSuccess: (data) => {
      toast.success('Post queued for publishing');
      router.push(`/posts/${data.post.id}`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to schedule post');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentDraftId) {
      toast.error('Please select an approved draft');
      return;
    }
    scheduleMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Scheduler</h1>
        <p className="mt-1 text-sm text-slate-400">
          Queue an approved draft immediately or schedule it for later.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-xl space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
      >
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Approved Draft
          </label>
          <select
            required
            value={contentDraftId}
            onChange={(e) => setContentDraftId(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
          >
            <option value="">Select an approved draft...</option>
            {approvedDrafts.map((d) => (
              <option key={d.id} value={d.id}>
                [{d.platform}] {d.caption.slice(0, 60)}...
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Platform
          </label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
          >
            <option value="INSTAGRAM">INSTAGRAM</option>
            <option value="FACEBOOK">FACEBOOK</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-300">
            Publish Timing
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode('immediate')}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${
                mode === 'immediate'
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300'
                  : 'border-slate-800 text-slate-400'
              }`}
            >
              Publish Immediately
            </button>
            <button
              type="button"
              onClick={() => setMode('scheduled')}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${
                mode === 'scheduled'
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300'
                  : 'border-slate-800 text-slate-400'
              }`}
            >
              Schedule Date & Time
            </button>
          </div>
        </div>

        {mode === 'scheduled' && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Scheduled At
            </label>
            <input
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={scheduleMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 disabled:opacity-50"
        >
          <CalendarClock className="h-4 w-4" />
          {scheduleMutation.isPending ? 'Scheduling...' : 'Schedule Post'}
        </button>
      </form>
    </div>
  );
}
