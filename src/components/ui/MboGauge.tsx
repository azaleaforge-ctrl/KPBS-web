'use client';

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useEffect, useState } from 'react';
import { classifyKategori, formatScoreID } from '@/lib/mbo';
import { MOTION_TOKENS } from '@/lib/motion';
import { KATEGORI_STYLE, KpiStatusBadge } from './KpiStatusBadge';

export function RollingScore({
  value,
  decimals = 1,
  className = '',
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  const motionVal = useMotionValue(value);
  const [animatedDisplay, setAnimatedDisplay] = useState(
    formatScoreID(value, decimals)
  );

  useEffect(() => {
    if (shouldReduce) {
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setAnimatedDisplay(formatScoreID(latest, decimals));
      },
    });
    return () => controls.stop();
  }, [value, decimals, shouldReduce, motionVal]);

  const display = shouldReduce
    ? formatScoreID(value, decimals)
    : animatedDisplay;

  return <span className={`font-mono-tabular ${className}`}>{display}</span>;
}

export function MboGauge({
  score,
  label = 'Skor Total MBO',
  subtitle,
  size = 176,
}: {
  score: number;
  label?: string;
  subtitle?: string;
  size?: number;
}) {
  const shouldReduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(score, 120));
  const kategori = classifyKategori(score);
  const style = KATEGORI_STYLE[kategori];

  const strokeWidth = 13;
  const radius = (size - strokeWidth - 12) / 2;
  const circumference = Number((2 * Math.PI * radius).toFixed(2));
  const progressRatio = clamped / 120;
  const targetDashOffset = Number((circumference * (1 - progressRatio)).toFixed(2));

  const dashMotion = useMotionValue(targetDashOffset);
  const animatedOffset = useTransform(dashMotion, (v) => v);

  useEffect(() => {
    if (shouldReduce) {
      dashMotion.set(targetDashOffset);
      return;
    }
    const controls = animate(dashMotion, targetDashOffset, MOTION_TOKENS.springOrganic);
    return () => controls.stop();
  }, [targetDashOffset, shouldReduce, dashMotion]);

  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <div className="flex flex-col items-center text-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-label={`${label}: ${formatScoreID(score)} (${kategori})`}
        >
          {/* 12 tick penanda keliling luar */}
          {ticks.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const rInner = radius + 8;
            const rOuter = radius + 11.5;
            const cx = size / 2;
            const cy = size / 2;
            return (
              <line
                key={deg}
                x1={(cx + rInner * Math.cos(rad)).toFixed(2)}
                y1={(cy + rInner * Math.sin(rad)).toFixed(2)}
                x2={(cx + rOuter * Math.cos(rad)).toFixed(2)}
                y2={(cy + rOuter * Math.sin(rad)).toFixed(2)}
                stroke="#D2CFC4"
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            );
          })}

          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#ECEBE4"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={style.bar}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            style={{
              strokeDashoffset: animatedOffset,
              filter: `drop-shadow(0 2px 6px ${style.bar}33)`,
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
          <span className="text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
            {label}
          </span>
          <RollingScore
            value={score}
            className={`font-display mt-0.5 text-3xl font-bold tracking-tight ${style.text}`}
          />
          <span className="font-mono-tabular text-[11px] text-ink-3">
            maks 120,0
          </span>
        </div>
      </div>

      <div className="mt-3">
        <KpiStatusBadge kategori={kategori} />
      </div>
      {subtitle && <p className="mt-2 text-xs text-ink-2">{subtitle}</p>}
    </div>
  );
}
