'use client';

import { motion, useReducedMotion } from 'motion/react';
import { TrendingUp } from 'lucide-react';
import { useId, useState } from 'react';
import { formatPeriodeLabel, formatScoreID } from '@/lib/mbo';
import { MOTION_TOKENS } from '@/lib/motion';
import type { Granularity, KpiKategori } from '@/lib/types';
import { Panel } from './Panel';
import { SegmentedControl } from './SegmentedControl';

export interface TrendPoint {
  periode: string;
  skor: number;
  kategori: KpiKategori;
}

const GRANULARITY_OPTIONS: Array<{ value: Granularity; label: string }> = [
  { value: 'MONTHLY', label: 'Bulanan' },
  { value: 'WEEKLY', label: 'Mingguan' },
  { value: 'DAILY', label: 'Harian' },
];

export function KpiTrendChart({
  points,
  granularity,
  onGranularityChange,
  loading = false,
}: {
  points: TrendPoint[];
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  loading?: boolean;
}) {
  const shouldReduce = useReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const gradId = useId();

  const width = 640;
  const height = 240;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const minY = 40;
  const maxY = 125;

  const yForScore = (score: number) => {
    const clamped = Math.max(minY, Math.min(maxY, score));
    const ratio = (clamped - minY) / (maxY - minY);
    return padTop + innerH * (1 - ratio);
  };

  const xForIndex = (idx: number) => {
    if (points.length <= 1) return padLeft + innerW / 2;
    return padLeft + (idx / (points.length - 1)) * innerW;
  };

  const coords = points.map((p, idx) => ({
    ...p,
    x: xForIndex(idx),
    y: yForScore(p.skor),
  }));

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaD =
    coords.length > 1
      ? `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const target110Y = yForScore(110);
  const target90Y = yForScore(90);
  const target70Y = yForScore(70);

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <Panel
      title="Grafik Tren Skor KPI Pribadi"
      description="Garis acuan target: Baik (90) dan Sangat Baik (110)"
      icon={TrendingUp}
      action={
        <SegmentedControl
          options={GRANULARITY_OPTIONS}
          value={granularity}
          onChange={onGranularityChange}
          layoutId="trend-granularity"
          size="sm"
          ariaLabel="Rentang waktu tren KPI"
        />
      }
    >
      <div className="relative">
        {loading ? (
          <div className="skeleton-shimmer h-[240px] w-full rounded-xl" />
        ) : points.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-line-strong bg-canvas text-sm text-ink-2">
            Belum ada data tren KPI yang disetujui untuk rentang waktu ini.
          </div>
        ) : (
          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label="Grafik garis tren skor KPI"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1F5F4A" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#1F5F4A" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[
                { y: target110Y, label: '110', color: '#1F5F4A' },
                { y: target90Y, label: '90', color: '#2F5D8A' },
                { y: target70Y, label: '70', color: '#94590F' },
              ].map((ref) => (
                <g key={ref.label}>
                  <line
                    x1={padLeft}
                    y1={ref.y}
                    x2={width - padRight}
                    y2={ref.y}
                    stroke={ref.color}
                    strokeOpacity={0.28}
                    strokeDasharray="4 4"
                    strokeWidth={1.2}
                  />
                  <text
                    x={padLeft - 8}
                    y={ref.y + 4}
                    textAnchor="end"
                    className="font-mono-tabular fill-ink-3 text-[10px]"
                  >
                    {ref.label}
                  </text>
                </g>
              ))}

              {/* Area gradasi di bawah kurva */}
              {areaD && (
                <motion.path
                  key={`area-${granularity}-${points.map((p) => p.periode).join(',')}`}
                  d={areaD}
                  fill={`url(#${gradId})`}
                  initial={shouldReduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.25, duration: 0.45 }}
                />
              )}

              {/* Garis panduan vertikal saat hover */}
              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={padTop}
                  x2={activePoint.x}
                  y2={padTop + innerH}
                  stroke="#1F5F4A"
                  strokeOpacity={0.35}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              )}

              {/* Garis utama tren */}
              <motion.path
                key={`${granularity}-${points.map((p) => p.periode).join(',')}`}
                d={pathD}
                fill="none"
                stroke="#1F5F4A"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={shouldReduce ? false : { pathLength: 0, opacity: 0.3 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={
                  shouldReduce
                    ? { duration: 0.1 }
                    : { duration: 0.65, ease: [0.16, 1, 0.3, 1] }
                }
              />

              {/* Titik data interaktif */}
              {coords.map((pt, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g key={pt.periode}>
                    <text
                      x={pt.x}
                      y={height - 10}
                      textAnchor="middle"
                      className="font-mono-tabular fill-ink-2 text-[10px]"
                    >
                      {pt.periode.slice(-5)}
                    </text>
                    <motion.circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6.5 : 4.5}
                      fill={pt.skor < 70 ? '#A63D33' : '#1F5F4A'}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      initial={shouldReduce ? false : { scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{
                        delay: shouldReduce ? 0 : idx * 0.04,
                        ...MOTION_TOKENS.springSnappy,
                      }}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={16}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(idx)}
                      onBlur={() => setHoveredIdx(null)}
                      tabIndex={0}
                      aria-label={`${formatPeriodeLabel(pt.periode)}: skor ${formatScoreID(pt.skor)} (${pt.kategori})`}
                    />
                  </g>
                );
              })}
            </svg>

            {activePoint && (
              <div
                style={{
                  left: `${(activePoint.x / width) * 100}%`,
                  top: `${Math.max(4, ((activePoint.y - 54) / height) * 100)}%`,
                }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 rounded-xl bg-pine px-3.5 py-2 text-xs text-white shadow-float"
              >
                <div className="font-medium text-white/80">
                  {formatPeriodeLabel(activePoint.periode)}
                </div>
                <div className="font-mono-tabular mt-0.5 font-bold">
                  Skor {formatScoreID(activePoint.skor)} · {activePoint.kategori}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
