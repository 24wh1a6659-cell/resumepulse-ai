import { memo, useEffect, useId, useState } from 'react';

interface CircularGaugeProps {
  score: number;
  label: string;
  subtitle: string;
  accent?: 'indigo' | 'emerald' | 'amber';
  size?: number;
}

export const CircularGauge = memo(function CircularGauge({
  score,
  label,
  subtitle,
  accent = 'indigo',
  size = 152,
}: CircularGaugeProps) {
  const safeScore = Number.isFinite(score) ? score : 0;
  const clampedScore = Math.max(0, Math.min(100, Math.round(safeScore)));
  const [animatedScore, setAnimatedScore] = useState(0);
  const [displayValue, setDisplayValue] = useState(0);
  const gradId = useId();

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setAnimatedScore(clampedScore);
      setDisplayValue(clampedScore);
      return;
    }

    const frame = requestAnimationFrame(() => {
      setAnimatedScore(clampedScore);
    });

    const duration = 650;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * clampedScore));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(rafId);
    };
  }, [clampedScore]);

  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;

  const gradientColors =
    accent === 'emerald'
      ? ['#10b981', '#34d399']
      : accent === 'amber'
        ? ['#f59e0b', '#fbbf24']
        : ['#6366f1', '#818cf8'];

  const scoreTextClass =
    accent === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-400'
      : accent === 'amber'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-indigo-600 dark:text-indigo-400';

  const trackTickRadius = radius - 12;

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={trackTickRadius}
            fill="none"
            strokeWidth={1}
            strokeDasharray="2 6"
            className="stroke-zinc-200 dark:stroke-zinc-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-zinc-200/80 dark:stroke-zinc-800/90"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            stroke={`url(#${gradId})`}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${scoreTextClass}`}>
            {displayValue}
          </span>
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
            of 100
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{label}</h3>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{subtitle}</p>
      </div>
    </div>
  );
});
