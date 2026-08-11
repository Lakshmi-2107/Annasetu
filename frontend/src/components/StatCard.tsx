import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  color?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendUp = true,
  color = 'emerald'
}) => {
  const colorMap: Record<string, { bg: string; border: string; iconBg: string; glow: string }> = {
    emerald: {
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
      iconBg: 'bg-emerald-500/20 text-emerald-400',
      glow: 'shadow-emerald'
    },
    gold: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      iconBg: 'bg-amber-500/20 text-amber-400',
      glow: 'shadow-gold'
    },
    amber: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      iconBg: 'bg-amber-500/20 text-amber-400',
      glow: 'shadow-gold'
    },
    blue: {
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
      iconBg: 'bg-blue-500/20 text-blue-400',
      glow: ''
    },
    sky: {
      bg: 'bg-sky-500/10',
      border: 'border-sky-500/20',
      iconBg: 'bg-sky-500/20 text-sky-400',
      glow: ''
    },
    teal: {
      bg: 'bg-teal-500/10',
      border: 'border-teal-500/20',
      iconBg: 'bg-teal-500/20 text-teal-400',
      glow: ''
    },
    purple: {
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/20',
      iconBg: 'bg-purple-500/20 text-purple-400',
      glow: ''
    },
    indigo: {
      bg: 'bg-indigo-500/10',
      border: 'border-indigo-500/20',
      iconBg: 'bg-indigo-500/20 text-indigo-400',
      glow: ''
    },
    red: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
      iconBg: 'bg-red-500/20 text-red-400',
      glow: ''
    }
  };

  const selectedColor = colorMap[color] || colorMap.emerald;

  return (
    <div className={`glass-card p-5 rounded-2xl border ${selectedColor.border} relative overflow-hidden transition-all duration-300 hover:-translate-y-1`}>
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider font-mono">
            {title}
          </span>
          <div className="text-2xl lg:text-3xl font-extrabold text-slate-100 mt-1 font-sans tracking-tight">
            {value}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
          )}
        </div>

        <div className={`p-3 rounded-2xl ${selectedColor.iconBg} border border-white/10 shadow-sm`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-medium">
          <div className={`flex items-center gap-1 ${trendUp ? 'text-emerald-400' : 'text-amber-400'}`}>
            {trendUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            <span>{trend}</span>
          </div>
          <span className="text-slate-400 text-[10px]">vs previous month</span>
        </div>
      )}
    </div>
  );
};
