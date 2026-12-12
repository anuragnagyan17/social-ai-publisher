'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GenerateContentPayload, Platform } from '@/types';

interface GenerateFormProps {
  onSubmit: (payload: GenerateContentPayload) => void;
  isLoading?: boolean;
}

export function GenerateForm({ onSubmit, isLoading = false }: GenerateFormProps) {
  const [businessName, setBusinessName] = useState('');
  const [industry, setIndustry] = useState('');
  const [topic, setTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [tone, setTone] = useState('Professional & Engaging');
  const [platform, setPlatform] = useState<Platform>('INSTAGRAM');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      businessName,
      industry,
      topic,
      targetAudience,
      tone,
      platform,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="businessName"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Business Name
          </label>
          <input
            id="businessName"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Acme Coffee"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="industry"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Industry
          </label>
          <input
            id="industry"
            required
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="Food & Beverage"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="topic"
          className="mb-1.5 block text-xs font-medium text-slate-300"
        >
          Topic
        </label>
        <input
          id="topic"
          required
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Autumn espresso blend launch"
          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="targetAudience"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Target Audience
          </label>
          <input
            id="targetAudience"
            required
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            placeholder="Coffee enthusiasts"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="tone"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Tone
          </label>
          <input
            id="tone"
            required
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="platform"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Platform
          </label>
          <select
            id="platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
          >
            <option value="INSTAGRAM">INSTAGRAM</option>
            <option value="FACEBOOK">FACEBOOK</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-95 disabled:opacity-50"
      >
        <Sparkles className="h-4 w-4" />
        {isLoading ? 'Generating...' : 'Generate Content'}
      </button>
    </form>
  );
}
