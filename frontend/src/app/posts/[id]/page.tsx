'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Clock, History } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ApprovalHistoryItem, Platform, PostStatus, PublishJob } from '@/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PlatformBadge } from '@/components/PlatformBadge';

interface PostJobDetails {
  postId: string;
  contentDraftId?: string | null;
  status: PostStatus;
  platform: Platform;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  externalPostId?: string | null;
  jobs: PublishJob[];
}

export default function PostDetailsPage() {
  const params = useParams<{ id: string }>();
  const postId = params.id;

  const { data: postDetails, isLoading } = useQuery({
    queryKey: ['post-job', postId],
    queryFn: () => apiFetch<PostJobDetails>(`/api/posts/${postId}/job`),
  });

  const draftId = postDetails?.contentDraftId;
  const { data: history = [] } = useQuery({
    queryKey: ['content-history', draftId],
    queryFn: () =>
      apiFetch<ApprovalHistoryItem[]>(`/api/content/${draftId}/history`),
    enabled: Boolean(draftId),
  });

  if (isLoading) {
    return <p className="text-sm text-slate-400">Loading post details...</p>;
  }

  if (!postDetails) {
    return <p className="text-sm text-rose-400">Post not found.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div>
          <h1 className="text-xl font-bold text-white">Post {postDetails.postId}</h1>
          {postDetails.externalPostId && (
            <p className="mt-1 text-xs text-slate-400">
              External ID: {postDetails.externalPostId}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <PlatformBadge platform={postDetails.platform} />
          <StatusBadge status={postDetails.status} />
        </div>
      </div>

      {/* Job Retry / Attempt Log */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-white">
            Publish Job &amp; Retry Log
          </h2>
        </div>
        {postDetails.jobs.length === 0 ? (
          <p className="text-sm text-slate-500">No jobs recorded.</p>
        ) : (
          <div className="space-y-3">
            {postDetails.jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-slate-400">
                    Job {job.id} (Attempts: {job.attempts})
                  </span>
                  <StatusBadge status={job.status} />
                </div>
                {job.lastError && (
                  <p className="mt-2 text-xs text-rose-400">
                    Last Error: {job.lastError}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approval History Timeline */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-4 w-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-white">
            Approval History Timeline
          </h2>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">
            No approval history available for this post.
          </p>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-300">
                    {item.action}
                  </span>
                  <StatusBadge status={item.status} />
                </div>
                {item.comment && (
                  <p className="mt-1 text-xs text-slate-400">{item.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
