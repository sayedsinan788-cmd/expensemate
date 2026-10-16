import React, { useState } from 'react';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
  percentage?: number;
}

export interface DonutChartProps {
  data: DonutSlice[];
  size?: number;
  currency?: string;
  centerLabel?: string;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  size = 220,
  currency = '₹',
  centerLabel = 'Total Expenses',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const total = data.reduce((acc, slice) => acc + slice.value, 0);

  if (total === 0 || data.length === 0) {
    return (
      <div
        style={{
          height: `${size}px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-dim)',
          fontSize: '13px',
        }}
      >
        No expense data recorded for this period
      </div>
    );
  }

  const radius = size * 0.38;
  const strokeWidth = size * 0.16;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Base background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth={strokeWidth}
          />

          {data.map((slice, idx) => {
            const slicePercent = slice.value / total;
            const strokeDasharray = `${slicePercent * circumference} ${circumference}`;
            const strokeDashoffset = -accumulatedPercent * circumference;
            accumulatedPercent += slicePercent;

            const isHovered = hoveredIdx === idx;

            return (
              <circle
                key={slice.label + idx}
                cx={center}
                cy={center}
                r={radius}
                fill="transparent"
                stroke={slice.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${center} ${center})`}
                style={{
                  transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                  cursor: 'pointer',
                  opacity: hoveredIdx !== null && !isHovered ? 0.45 : 1,
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

        {/* Center label */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            textAlign: 'center',
            padding: '10px',
          }}
        >
          <span style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {hoveredIdx !== null ? data[hoveredIdx].label : centerLabel}
          </span>
          <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
            {currency}
            {hoveredIdx !== null
              ? data[hoveredIdx].value.toLocaleString()
              : total.toLocaleString()}
          </span>
          {hoveredIdx !== null && (
            <span style={{ fontSize: '11px', fontWeight: 600, color: data[hoveredIdx].color }}>
              {Math.round((data[hoveredIdx].value / total) * 100)}%
            </span>
          )}
        </div>
      </div>

      {/* Legend */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '10px',
          width: '100%',
        }}
      >
        {data.map((slice, idx) => (
          <div
            key={slice.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: hoveredIdx === idx ? 'var(--bg-card-hover)' : 'transparent',
              cursor: 'pointer',
              transition: 'background var(--transition-fast)',
            }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: slice.color,
                flexShrink: 0,
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 500,
                  color: 'var(--text-main)',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                }}
              >
                {slice.label}
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                {currency}
                {slice.value.toLocaleString()} ({Math.round((slice.value / total) * 100)}%)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
