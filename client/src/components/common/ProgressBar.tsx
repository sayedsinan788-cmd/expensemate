import React from 'react';

export interface ProgressBarProps {
  percentage: number;
  color?: string;
  height?: number;
  showLabel?: boolean;
  dynamicBudgetColor?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  color,
  height = 8,
  showLabel = false,
  dynamicBudgetColor = false,
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));

  let barColor = color || 'var(--primary-500)';
  if (dynamicBudgetColor) {
    if (clamped >= 90) {
      barColor = 'var(--expense-color)';
    } else if (clamped >= 75) {
      barColor = 'var(--warning-color)';
    } else {
      barColor = 'var(--income-color)';
    }
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600 }}>
          <span style={{ color: 'var(--text-muted)' }}>Progress</span>
          <span style={{ color: barColor }}>{clamped}%</span>
        </div>
      )}
      <div
        style={{
          width: '100%',
          height: `${height}px`,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: `${clamped}%`,
            height: '100%',
            backgroundColor: barColor,
            borderRadius: 'var(--radius-full)',
            transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.3s ease',
          }}
        />
      </div>
    </div>
  );
};
