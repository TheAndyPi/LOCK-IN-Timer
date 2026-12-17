import React, { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BarChart3, CheckCircle2, Clock, Pin, PinOff, X } from 'lucide-react';
import { AttentionSample, SessionData } from '../types';

interface StatsProps {
  history: SessionData[];
  attentionHistory?: AttentionSample[];
  onClose?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  className?: string;
}

type TimeRange = 'week' | 'day' | 'hour';

const dayFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

export const Stats: React.FC<StatsProps> = React.memo(
  ({ history, attentionHistory = [], onClose, isPinned = false, onTogglePin, className = '' }) => {
    const [range, setRange] = useState<TimeRange>('hour');

    const data = useMemo<Array<{ label: string; value: number; metric: 'Score' | 'Mins' }>>(() => {
      const now = Date.now();

      if (range === 'hour') {
        const oneHourAgo = now - 60 * 60 * 1000;
        const relevantSamples = attentionHistory.filter((s) => s.timestamp >= oneHourAgo);

        const buckets = new Map<string, { total: number; count: number }>();
        for (let i = 59; i >= 0; i--) {
          const d = new Date(now - i * 60 * 1000);
          const label = `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
          buckets.set(label, { total: 0, count: 0 });
        }

        for (const s of relevantSamples) {
          const d = new Date(s.timestamp);
          const label = `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
          const entry = buckets.get(label);
          if (entry) {
            entry.total += s.score;
            entry.count += 1;
          }
        }

        return Array.from(buckets.entries()).map(([label, { total, count }]) => ({
          label,
          value: count > 0 ? Math.round(total / count) : 0,
          metric: 'Score' as const,
        }));
      }

      const completedFocus = history.filter((s) => s.type === 'FOCUS' && s.completed);

      if (range === 'week') {
        const buckets = new Map<string, { label: string; minutes: number }>();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now - i * 24 * 60 * 60 * 1000);
          const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
          buckets.set(key, { label: dayFormatter.format(d), minutes: 0 });
        }

        for (const s of completedFocus) {
          const d = new Date(s.timestamp);
          const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
          const entry = buckets.get(key);
          if (entry) entry.minutes += s.duration / 60;
        }

        return Array.from(buckets.values()).map(({ label, minutes }) => ({
          label,
          value: Math.round(minutes),
          metric: 'Mins' as const,
        }));
      }

      // Last 24 Hours
      const buckets = new Map<string, number>();
      for (let i = 23; i >= 0; i--) {
        const d = new Date(now - i * 60 * 60 * 1000);
        buckets.set(`${d.getHours()}:00`, 0);
      }

      const dayAgo = now - 24 * 60 * 60 * 1000;
      for (const s of completedFocus) {
        if (s.timestamp >= dayAgo) {
          const d = new Date(s.timestamp);
          const label = `${d.getHours()}:00`;
          const prev = buckets.get(label);
          if (prev !== undefined) buckets.set(label, prev + s.duration / 60);
        }
      }

      return Array.from(buckets.entries()).map(([label, minutes]) => ({
        label,
        value: Math.round(minutes),
        metric: 'Mins' as const,
      }));
    }, [history, attentionHistory, range]);

    const totalTime = useMemo(
      () =>
        Math.round(
          history.reduce((acc, s) => (s.type === 'FOCUS' && s.completed ? acc + s.duration : acc), 0) / 60
        ),
      [history]
    );

    const completedSessions = useMemo(
      () => history.filter((s) => s.type === 'FOCUS' && s.completed).length,
      [history]
    );

    const avgIntegrityLastHour = useMemo(() => {
      const cutoff = Date.now() - 60 * 60 * 1000;
      const recent = attentionHistory.filter((s) => s.timestamp >= cutoff);
      if (recent.length === 0) return null;
      return Math.round(recent.reduce((sum, s) => sum + s.score, 0) / recent.length);
    }, [attentionHistory]);

    const getBarColor = (val: number) => {
      if (range !== 'hour') return 'var(--color-accent)';
      if (val >= 80) return '#10b981';
      if (val >= 50) return '#f59e0b';
      return '#ef4444';
    };

    if (isPinned) {
      return (
        <div
          className={`glass-panel rounded-2xl p-4 w-72 shadow-xl shadow-black/30 transition-all ${className}`}
        >
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-[11px] font-semibold text-main/70 uppercase tracking-wider flex items-center gap-1.5">
              <Activity size={13} className="text-danger-red" /> Live Telemetry
            </h3>
            <div className="flex gap-1 items-center">
              <button
                onClick={() => setRange('hour')}
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                  range === 'hour'
                    ? 'bg-danger-red text-on-accent'
                    : 'bg-surface-2 text-main/55 hover:text-main'
                }`}
              >
                1H
              </button>
              <button
                onClick={() => setRange('day')}
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                  range === 'day'
                    ? 'bg-danger-red text-on-accent'
                    : 'bg-surface-2 text-main/55 hover:text-main'
                }`}
              >
                24H
              </button>
              {onTogglePin && (
                <button
                  onClick={onTogglePin}
                  className="text-main/45 hover:text-danger-red ml-1 p-1 rounded-lg hover:bg-surface-2 transition-colors cursor-pointer"
                  aria-label="Unpin stats widget"
                  title="Unpin"
                >
                  <PinOff size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-dim)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: 'var(--color-text)',
                  }}
                  itemStyle={{ color: 'var(--color-text)' }}
                  cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                />
                <Bar
                  dataKey="value"
                  isAnimationActive={false}
                  radius={[3, 3, 0, 0]}
                  barSize={range === 'day' ? 6 : range === 'hour' ? 3 : 12}
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(entry.value)} />
                  ))}
                </Bar>
                <XAxis dataKey="label" hide />
                {range === 'hour' && <YAxis domain={[0, 100]} hide />}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-between mt-2.5 text-[10px] text-main/45 font-mono uppercase tracking-wider">
            <span>{range === 'hour' ? 'Avg Integrity' : 'Focus Time'}</span>
            <span>{range === 'hour' ? 'Last 60m' : range === 'day' ? 'Last 24h' : 'Last 7d'}</span>
          </div>
        </div>
      );
    }

    return (
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md z-[60] flex flex-col items-center justify-center p-4 sm:p-6 animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-label="Performance Record"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div className="w-full max-w-4xl glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/50 relative animate-scale-in">
          {/* Header */}
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6 pb-4 border-b border-border-subtle">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-danger-red/15 border border-danger-red/30 text-danger-red flex items-center justify-center">
                <BarChart3 size={20} />
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-main">
                  Performance Record
                </h2>
                <p className="text-xs text-main/50">Focus sessions and real-time attention telemetry</p>
              </div>
            </div>

            <div className="flex gap-2 items-center">
              {onTogglePin && (
                <button
                  onClick={onTogglePin}
                  className="h-9 px-3.5 rounded-xl bg-surface-2 hover:bg-border-strong border border-border-subtle text-main/80 hover:text-main text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Pin size={13} /> Pin Widget
                </button>
              )}
              <button
                onClick={onClose}
                className="h-9 w-9 rounded-xl hover:bg-surface-2 text-main/55 hover:text-main flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close stats"
              >
                <X size={19} />
              </button>
            </div>
          </div>

          {/* Range Switcher */}
          <div className="flex justify-end mb-5">
            <div className="inline-flex p-1 rounded-xl bg-void-black/60 border border-border-subtle gap-1">
              {(
                [
                  { id: 'hour', label: 'Last Hour' },
                  { id: 'day', label: '24 Hours' },
                  { id: 'week', label: '7 Days' },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setRange(id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    range === id
                      ? 'bg-danger-red text-on-accent shadow-sm'
                      : 'text-main/55 hover:text-main'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Chart Container */}
          <div className="h-72 sm:h-80 w-full mb-6 bg-void-black/50 rounded-2xl p-4 border border-border-subtle">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
                <XAxis
                  dataKey="label"
                  stroke="var(--border-strong)"
                  tick={{ fill: 'currentColor', opacity: 0.5, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  interval={range === 'day' ? 2 : range === 'hour' ? 5 : 0}
                />
                <YAxis
                  stroke="var(--border-strong)"
                  tick={{ fill: 'currentColor', opacity: 0.5, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  unit={range === 'hour' ? '%' : 'm'}
                  domain={range === 'hour' ? [0, 100] : ['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-dim)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: 'var(--color-text)',
                  }}
                  itemStyle={{ color: 'var(--color-text)' }}
                  cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                  formatter={(value: number | string | undefined) => [
                    `${value ?? 0} ${range === 'hour' ? '%' : 'mins'}`,
                    range === 'hour' ? 'Integrity' : 'Focus Time',
                  ]}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={range === 'hour' ? 6 : undefined}>
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(entry.value)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <StatBox
              icon={<Clock size={16} className="text-danger-red" />}
              label="Total Focus Time"
              value={`${totalTime}m`}
            />
            <StatBox
              icon={<CheckCircle2 size={16} className="text-emerald-400" />}
              label="Sessions Completed"
              value={completedSessions.toString()}
            />
            <StatBox
              icon={<Activity size={16} className="text-sky-400" />}
              label="Avg Integrity (1h)"
              value={avgIntegrityLastHour !== null ? `${avgIntegrityLastHour}%` : '—'}
            />
          </div>
        </div>
      </div>
    );
  }
);

const StatBox: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="bg-void-black/50 p-4 rounded-2xl border border-border-subtle flex items-center gap-3.5">
    <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border-subtle flex items-center justify-center shrink-0">
      {icon}
    </div>
    <div>
      <p className="text-main/50 text-xs font-medium">{label}</p>
      <p className="text-2xl font-mono font-bold text-main tabular-nums">{value}</p>
    </div>
  </div>
);
