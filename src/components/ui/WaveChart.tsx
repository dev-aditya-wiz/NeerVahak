/**
 * NeerVahak - Wave Chart Components
 * Inspired by Recharts + Windy.com + Earth Nullschool aesthetics
 */

import type { ReactNode } from 'react';
import {
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  ComposedChart,
  Bar,
} from 'recharts';
import { motion } from 'framer-motion';
import { Waves, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface WaveDataPoint {
  time: string;
  height: number;
  period: number;
  direction: number;
}

interface WaveChartProps {
  data: WaveDataPoint[];
  height?: number;
  className?: string;
  showPeriod?: boolean;
  showDirection?: boolean;
}

export function WaveHeightChart({
  data,
  height = 200,
  className = '',
  showPeriod = true,
  showDirection = true,
}: WaveChartProps): ReactNode {
  const maxHeight = Math.max(...data.map(d => d.height), 1);
  const minHeight = Math.min(...data.map(d => d.height), 0);

  return (
    <motion.div
      className={`bg-white/5 dark:bg-slate-900/50 rounded-xl p-4 border border-white/10 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Waves className="w-5 h-5 text-sky-400" />
          Wave Height Forecast
        </h3>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-400" />
            Rising
          </span>
          <span className="flex items-center gap-1">
            <TrendingDown className="w-3 h-3 text-red-400" />
            Falling
          </span>
        </div>
      </div>

      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="waveGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="periodGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#ffffff/10"
              vertical={false}
            />

            <XAxis
              dataKey="time"
              stroke="#ffffff/50"
              fontSize={11}
              tickFormatter={(value) => value}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />

            <YAxis
              dataKey="height"
              stroke="#ffffff/50"
              fontSize={11}
              tickFormatter={(value) => `${value}m`}
              tickLine={false}
              axisLine={false}
              width={50}
              domain={[0, Math.max(maxHeight * 1.2, 3)]}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                border: '1px solid #38bdf8/30',
                borderRadius: '12px',
                padding: '12px',
              }}
              labelStyle={{ color: '#38bdf8', fontWeight: 600 }}
              formatter={(value) => [`${Number(value).toFixed(1)}m`, 'Wave Height']}
              itemStyle={{ color: '#fbbf24' }}
            />

            <Legend
              layout="horizontal"
              align="center"
              verticalAlign="bottom"
              iconType="circle"
              iconSize={8}
              height={30}
            />

            {/* Wave Height Area */}
            <Area
              type="monotone"
              dataKey="height"
              name="Height (m)"
              stroke="#0ea5e9"
              fill="url(#waveGradient)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 6, fill: '#0ea5e9', strokeWidth: 2 }}
            />

            {/* Period Line */}
            {showPeriod && (
              <Line
                type="monotone"
                dataKey="period"
                name="Period (s)"
                stroke="#fbbf24"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={{ r: 5, fill: '#fbbf24', strokeWidth: 2 }}
                yAxisId="right"
              />
            )}

            {/* Reference Lines */}
            <ReferenceLine y={1.5} stroke="#fbbf24" strokeDasharray="3 3" label={{ position: 'left', value: 'Caution: 1.5m', fill: '#fbbf24', fontSize: 10 }} />
            <ReferenceLine y={2.5} stroke="#ef4444" strokeDasharray="3 3" label={{ position: 'left', value: 'Danger: 2.5m', fill: '#ef4444', fontSize: 10 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

interface SwellDirectionDataPoint {
  time: string;
  direction: number;
  height: number;
  period: number;
}

export function SwellDirectionChart({
  data,
  height = 180,
  className = '',
}: { data: SwellDirectionDataPoint[]; height?: number; className?: string }): ReactNode {
  return (
    <motion.div
      className={`bg-white/5 dark:bg-slate-900/50 rounded-xl p-4 border border-white/10 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
        <Waves className="w-5 h-5 text-sky-400" />
        Swell Direction & Height
      </h3>

      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff/10" vertical={false} />

            <XAxis
              dataKey="time"
              stroke="#ffffff/50"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />

            <YAxis
              dataKey="direction"
              stroke="#ffffff/50"
              fontSize={11}
              tickFormatter={(value) => `${value}°`}
              tickLine={false}
              axisLine={false}
              domain={[0, 360]}
              width={50}
            />

            <YAxis
              yAxisId="right"
              dataKey="height"
              stroke="#ffffff/50"
              fontSize={11}
              tickFormatter={(value) => `${value}m`}
              tickLine={false}
              axisLine={false}
              orientation="right"
              width={50}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                border: '1px solid #38bdf8/30',
                borderRadius: '12px',
                padding: '12px',
              }}
              formatter={(value, name) => {
                const numericValue = Number(value);
                if (name === 'direction') return [`${numericValue}°`, 'Direction'];
                if (name === 'height') return [`${numericValue.toFixed(1)}m`, 'Height'];
                if (name === 'period') return [`${numericValue.toFixed(1)}s`, 'Period'];
                return [value, name];
              }}
            />

            {/* Direction Line */}
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="direction"
              name="Direction (°)"
              stroke="#38bdf8"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, fill: '#38bdf8' }}
            />

            {/* Height Bar */}
            <Bar
              yAxisId="right"
              dataKey="height"
              name="Height (m)"
              fill="#fbbf24"
              radius={[4, 4, 0, 0]}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function WaveStatCard({
  label,
  value,
  unit,
  trend,
  icon,
  className = '',
}: {
  label: string;
  value: number | string;
  unit: string;
  trend?: 'up' | 'down' | 'stable';
  icon: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <motion.div
      className={`bg-white/5 dark:bg-slate-900/50 rounded-xl p-4 border border-white/10 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider">{label}</p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-3xl font-bold text-white">{value}</span>
            <span className="text-slate-400">{unit}</span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-sky-500/20 flex items-center justify-center">
          {icon}
        </div>
      </div>

      {trend !== undefined && (
        <div className="flex items-center gap-1 mt-3 text-sm">
          {trend === 'up' && <TrendingUp className="w-4 h-4 text-emerald-400" />}
          {trend === 'down' && <TrendingDown className="w-4 h-4 text-red-400" />}
          {trend === 'stable' && <Minus className="w-4 h-4 text-slate-400" />}
          <span className={`font-medium ${trend === 'up' ? 'text-emerald-400' : trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
            {trend === 'up' ? 'Rising' : trend === 'down' ? 'Falling' : 'Stable'}
          </span>
        </div>
      )}
    </motion.div>
  );
}