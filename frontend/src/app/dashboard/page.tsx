'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { DashboardSummary } from '@/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PlatformBadge } from '@/components/PlatformBadge';

const PIPELINE_STAGES: Array<{
  key: keyof DashboardSummary['pipeline'];
  label: string;
}> = [
  { key: 'QUEUED', label: 'Queued' },
  { key: 'SCHEDULED', label: 'Scheduled' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'FAILED', label: 'Failed' },
];

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => apiFetch<DashboardSummary>('/api/dashboard/summary'),
  });

  const stats = [
    {
      label: 'Total Posts',
      value: data?.totalPosts ?? 0,
      icon: FileText,
      accent: 'text-indigo-400',
    },
    {
      label: 'Scheduled',
      value: data?.scheduled ?? 0,
      icon: CalendarClock,
      accent: 'text-violet-400',
    },
    {
      label: 'Published',
      value: data?.published ?? 0,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'Failed Jobs',
      value: data?.failedJobs ?? 0,
      icon: AlertTriangle,
      accent: 'text-rose-400',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          Overview of your AI content pipeline and publishing jobs.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {isLoading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Status Pipeline */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-200">
          Publishing Pipeline
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {PIPELINE_STAGES.map((stage, idx) => (
            <div key={stage.key} className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-center min-w-[110px]">
                <p className="text-xs text-slate-400">{stage.label}</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {data?.pipeline?.[stage.key] ?? 0}
                </p>
              </div>
              {idx < PIPELINE_STAGES.length - 1 && (
                <ArrowRight className="h-4 w-4 text-slate-600" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Posts Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-200">
          Recent Activity
        </h2>
        {!data?.recentPosts?.length ? (
          <p className="text-sm text-slate-500">
            No posts yet. Generate and approve a draft to schedule your first post.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-3 font-medium">Platform</th>
                  <th className="pb-3 font-medium">Caption</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.recentPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-800/30">
                    <td className="py-3">
                      <PlatformBadge platform={post.platform} />
                    </td>
                    <td className="max-w-md truncate py-3 text-slate-300">
                      {post.caption}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={post.status} />
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/posts/${post.id}`}
                        className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
