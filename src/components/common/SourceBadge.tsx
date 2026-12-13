import React from 'react';
import { Database, HardDrive, Radio, WifiOff } from 'lucide-react';
import { DataSourceType } from '@/types/entertainment';

interface SourceBadgeProps {
  source: DataSourceType;
  label?: string;
}

const CONFIG: Record<
  DataSourceType,
  { text: string; classes: string; icon: React.ReactNode }
> = {
  live: {
    text: 'Live TMDB Data',
    classes: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    icon: <Radio className="h-3 w-3" />,
  },
  demo: {
    text: 'Sample / Demo Data',
    classes: 'border-amber-400/35 bg-amber-500/10 text-[#F5C451]',
    icon: <Database className="h-3 w-3" />,
  },
  local: {
    text: 'Local Browser Data',
    classes: 'border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#38BDF8]',
    icon: <HardDrive className="h-3 w-3" />,
  },
  unavailable: {
    text: 'Data Unavailable',
    classes: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    icon: <WifiOff className="h-3 w-3" />,
  },
};

export const SourceBadge: React.FC<SourceBadgeProps> = ({ source, label }) => {
  const cfg = CONFIG[source];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cfg.classes}`}
    >
      {cfg.icon}
      {label ?? cfg.text}
    </span>
  );
};
