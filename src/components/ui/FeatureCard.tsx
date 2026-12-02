/**
 * NeerVahak - Feature Cards & UI Components
 * Inspired by Saildrone, OpenTyphoon, Global Fishing Watch
 */

import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Globe, Zap, TrendingUp, TrendingDown,
  Anchor, CheckCircle, XCircle, AlertTriangle, Info, ChevronDown
} from 'lucide-react';

// Feature Card - Inspired by Saildrone/OpenTyphoon
interface FeatureCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  metric?: string;
  metricLabel?: string;
  trend?: 'up' | 'down' | 'stable';
  variant?: 'default' | 'highlight' | 'glass' | 'bordered';
  className?: string;
  onClick?: () => void;
  children?: ReactNode;
}

export function FeatureCard({
  icon,
  title,
  description,
  metric,
  metricLabel,
  trend,
  variant = 'glass',
  className = '',
  onClick,
  children,
}: FeatureCardProps): ReactNode {
  const variants = {
    default: 'bg-white/5 dark:bg-slate-900/50 border border-white/10',
    highlight: 'bg-gradient-to-br from-sky-500/20 to-cyan-500/10 border border-sky-400/30',
    glass: 'bg-white/5 dark:bg-slate-900/50 backdrop-blur-sm border border-white/10',
    bordered: 'bg-transparent border-2 border-sky-400/30',
  };

  return (
    <motion.div
      className={`${variants[variant]} rounded-2xl p-6 ${className} transition-all duration-300 hover:border-sky-400/50 hover:shadow-[0_0_30px_rgba(14,165,233,0.1)]`}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
    >
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-xl bg-sky-500/20 flex items-center justify-center shrink-0">
          {icon}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-white mb-1">{title}</h3>
          <p className="text-slate-300 text-sm leading-relaxed">{description}</p>

          {(metric || metricLabel) && (
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/10">
              {metric && (
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-sky-300">{metric}</span>
                  {metricLabel && <span className="text-slate-400 text-sm">{metricLabel}</span>}
                </div>
              )}
              {trend && (
                <div className="flex items-center gap-1 text-sm">
                  {trend === 'up' && <TrendingUp className="w-4 h-4 text-emerald-400" />}
                  {trend === 'down' && <TrendingDown className="w-4 h-4 text-red-400" />}
                  <span className={`font-medium ${
                    trend === 'up' ? 'text-emerald-400' : 'text-red-400'
                  }`}>
                    {trend === 'up' ? 'Improving' : 'Declining'}
                  </span>
                </div>
              )}
              {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Hero Stat Card - Inspired by Saildrone stats
export function HeroStatCard({
  label,
  value,
  unit = '',
  icon,
  trend,
  className = '',
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: ReactNode;
  trend?: 'up' | 'down' | 'stable';
  className?: string;
}): ReactNode {
  return (
    <motion.div
      className={`bg-gradient-to-br from-white/10 to-white/5 rounded-2xl p-6 border border-white/10 ${className}`}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">{label}</p>
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-extrabold text-white">{value}</span>
            {unit && <span className="text-slate-400 ml-1">{unit}</span>}
          </div>
        </div>
        <div className="w-16 h-16 rounded-xl bg-sky-500/20 flex items-center justify-center">
          {icon}
        </div>
      </div>

      {trend && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/10">
          {trend === 'up' && <TrendingUp className="w-5 h-5 text-emerald-400" />}
          {trend === 'down' && <TrendingDown className="w-5 h-5 text-red-400" />}
          <span className={`font-medium ${trend === 'up' ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend === 'up' ? 'Improving' : 'Declining'}
          </span>
        </div>
      )}
    </motion.div>
  );
}

// Mission Metrics - Inspired by Global Fishing Watch
export function MissionMetrics({ className = '' }: { className?: string }): ReactNode {
  const metrics = [
    { label: 'Fishermen Protected', value: '400+', unit: '/year', icon: <Shield className="w-8 h-8 text-emerald-400" />, trend: 'up' as const },
    { label: 'Vessels Monitored', value: '8', unit: 'Types', icon: <Anchor className="w-8 h-8 text-sky-400" />, trend: 'stable' as const },
    { label: 'Coastal Languages', value: '6', unit: 'Supported', icon: <Globe className="w-8 h-8 text-amber-400" />, trend: 'up' as const },
    { label: 'Offline Ready', value: '100%', unit: 'PWA', icon: <Zap className="w-8 h-8 text-amber-400" />, trend: 'stable' as const },
  ];

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 ${className}`}>
      {metrics.map((metric, i) => (
        <HeroStatCard key={i} {...metric} />
      ))}
    </div>
  );
}

// Badge Components - Inspired by shadcn-ui
interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Badge({ children, variant = 'default', size = 'md', className = '' }: BadgeProps): ReactNode {
  const variants = {
    default: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
    success: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
    warning: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
    danger: 'bg-red-500/20 text-red-300 border border-red-500/30',
    info: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
    outline: 'bg-transparent text-slate-300 border border-white/20',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-1.5 text-base',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
}

// Status Indicators - Traffic light system for fisherman
interface StatusIndicatorProps {
  status: 'safe' | 'caution' | 'danger';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  pulse?: boolean;
}

export function StatusIndicator({ status, label, size = 'md', pulse = true }: StatusIndicatorProps): ReactNode {
  const statusConfig = {
    safe: { color: 'text-emerald-400', bg: 'bg-emerald-400', label: 'SAFE', icon: CheckCircle },
    caution: { color: 'text-amber-400', bg: 'bg-amber-400', label: 'CAUTION', icon: AlertTriangle },
    danger: { color: 'text-red-400', bg: 'bg-red-400', label: 'DANGER', icon: XCircle },
  };

  const config = statusConfig[status];

  const sizes = {
    sm: { dot: 'w-2 h-2', text: 'text-xs', container: 'px-2 py-1' },
    md: { dot: 'w-3 h-3', text: 'text-sm', container: 'px-3 py-1.5' },
    lg: { dot: 'w-4 h-4', text: 'text-base', container: 'px-4 py-2' },
  };

  const s = sizes[size];

  return (
    <div className={`inline-flex items-center gap-2 ${s.container} rounded-full bg-white/5 border border-white/10`}>
      <div className={`relative flex items-center gap-2 ${s.container}`}>
        <motion.div
          className={`rounded-full ${config.bg} ${s.dot}`}
          animate={pulse ? { scale: [1, 1.3, 1], opacity: [1, 0.5, 1] } : {}}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {label && <span className={`font-bold ${config.color} ${s.text}`}>{label}</span>}
        {!label && <span className={`font-bold ${config.color} ${s.text}`}>{config.label}</span>}
      </div>
    </div>
  );
}

// Alert Banner - For safety warnings
interface AlertBannerProps {
  type: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
  onClose?: () => void;
  className?: string;
}

export function AlertBanner({ type, title, message, action, onClose, className = '' }: AlertBannerProps): ReactNode {
  const config = {
    info: { bg: 'bg-sky-500/20', border: 'border-sky-400/30', icon: Info, text: 'text-sky-300', titleColor: 'text-sky-200' },
    warning: { bg: 'bg-amber-500/20', border: 'border-amber-400/30', icon: AlertTriangle, text: 'text-amber-300', titleColor: 'text-amber-200' },
    danger: { bg: 'bg-red-500/20', border: 'border-red-400/30', icon: AlertTriangle, text: 'text-red-300', titleColor: 'text-red-200' },
    success: { bg: 'bg-emerald-500/20', border: 'border-emerald-400/30', icon: CheckCircle, text: 'text-emerald-300', titleColor: 'text-emerald-200' },
  };

  const configType = config[type];
  const Icon = configType.icon;

  return (
    <motion.div
      className={`${configType.bg} ${configType.border} rounded-xl p-4 ${className}`}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <div className="flex gap-3">
        <div className={`w-8 h-8 rounded-full ${configType.bg.replace('/20', '/30')} flex items-center justify-center shrink-0`}>
          <Icon className="w-5 h-5" />
        </div>

        <div className="flex-1">
          <h4 className={`font-semibold ${configType.titleColor}`}>{title}</h4>
          <p className={`${configType.text} text-sm mt-1`}>{message}</p>
        </div>

        <div className="flex items-center gap-2">
          {action && (
            <motion.button
              onClick={action.onClick}
              className="px-4 py-2 rounded-lg font-medium text-white bg-white/20 hover:bg-white/30 transition-colors"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {action.label}
            </motion.button>
          )}
          {onClose && (
            <motion.button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white transition-colors rounded-lg"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <XCircle className="w-5 h-5" />
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Expandable Card - For detailed technical info (Engineer Mode)
interface ExpandableCardProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

export function ExpandableCard({ title, icon, children, defaultOpen = false, className = '' }: ExpandableCardProps): ReactNode {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <motion.div
      className={`bg-white/5 dark:bg-slate-900/50 rounded-2xl border border-white/10 overflow-hidden ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center gap-3 text-left"
      >
        {icon && <span className="w-10 h-10 rounded-xl bg-sky-500/20 flex items-center justify-center">{icon}</span>}
        <div className="flex-1 text-left">
          <h3 className="font-semibold text-white">{title}</h3>
          <p className="text-xs text-slate-400">{isOpen ? 'Click to collapse' : 'Click to expand'}</p>
        </div>
        <motion.div
          className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4 text-slate-400" />
        </motion.div>
      </button>

      <motion.div
        initial={false}
        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <div className="px-6 pb-6 border-t border-white/10">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}