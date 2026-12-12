import { Camera, Globe } from 'lucide-react';
import { Platform } from '@/types';

export function PlatformBadge({ platform }: { platform: Platform }) {
  const isInstagram = platform === 'INSTAGRAM';
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-800/80 px-2.5 py-0.5 text-xs font-medium text-slate-200">
      {isInstagram ? (
        <Camera className="h-3.5 w-3.5 text-pink-400" />
      ) : (
        <Globe className="h-3.5 w-3.5 text-blue-400" />
      )}
      {platform}
    </span>
  );
}
