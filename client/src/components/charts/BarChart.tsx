import React, { useState } from 'react';
import { MonthlyTrendItem } from '../../types';

export interface BarChartProps {
  data: MonthlyTrendItem[];
  currency?: string;
  height?: number;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  currency = '₹',
  height = 240,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  if (!data || data.length === 0) {
    return (
      <div
        style={{
          height: `${height}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-dim)',
          fontSize: '13px',
        }}
      >
        No historical trends available
      </div>
    );
  }

  // Find max value across income and expense for scaling
  const maxVal = Math.max(
    ...data.flatMap((d) => [d.income, d.expense]),
    1000
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%' }}>
      {/* Legend */}
      <div style={{ display: 'flex', gap: '18px', justifyContent: 'flex-end', fontSize: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--income-color)' }} />
          <span style={{ color: 'var(--text-muted)' }}>Income</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--expense-color)' }} />
          <span style={{ color: 'var(--text-muted)' }}>Expense</span>
        </div>
      </div>

      {/* Chart Canvas */}
      <div
        style={{
          height: `${height}px`,
          display: 'flex',
          alignItems: 'flex-end',
          gap: '12px',
          paddingBottom: '26px',
          borderBottom: '1px solid var(--border-subtle)',
          position: 'relative',
        }}
      >
        {data.map((item) => {
          const incomeHeight = Math.max(4, (item.income / maxVal) * (height - 40));
          const expenseHeight = Math.max(4, (item.expense / maxVal) * (height - 40));
          const isHovered = hoveredMonth === item.month;

          return (
            <div
              key={item.month}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                height: '100%',
                justifyContent: 'flex-end',
                position: 'relative',
                cursor: 'pointer',
              }}
              onMouseEnter={() => setHoveredMonth(item.month)}
              onMouseLeave={() => setHoveredMonth(null)}
            >
              {/* Tooltip on hover */}
              {isHovered && (
                <div
                  className="glass-panel"
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    marginBottom: '8px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    whiteSpace: 'nowrap',
                    zIndex: 10,
                    boxShadow: 'var(--shadow-md)',
                    backgroundColor: 'var(--bg-card-solid)',
                    border: '1px solid var(--border-medium)',
                    pointerEvents: 'none',
                  }}
                >
                  <div style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                    {item.month}
                  </div>
                  <div style={{ color: 'var(--income-color)' }}>
                    Income: {currency}
                    {item.income.toLocaleString()}
                  </div>
                  <div style={{ color: 'var(--expense-color)' }}>
                    Expense: {currency}
                    {item.expense.toLocaleString()}
                  </div>
                  <div style={{ color: item.savings >= 0 ? 'var(--income-color)' : 'var(--expense-color)', marginTop: '2px', fontWeight: 600 }}>
                    Net: {currency}
                    {item.savings.toLocaleString()}
                  </div>
                </div>
              )}

              {/* Bars side by side */}
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', width: '100%', justifyContent: 'center' }}>
                <div
                  style={{
                    width: '40%',
                    maxWidth: '24px',
                    height: `${incomeHeight}px`,
                    backgroundColor: 'var(--income-color)',
                    borderRadius: '4px 4px 0 0',
                    transition: 'all 0.3s ease',
                    opacity: isHovered ? 1 : 0.85,
                  }}
                />
                <div
                  style={{
                    width: '40%',
                    maxWidth: '24px',
                    height: `${expenseHeight}px`,
                    backgroundColor: 'var(--expense-color)',
                    borderRadius: '4px 4px 0 0',
                    transition: 'all 0.3s ease',
                    opacity: isHovered ? 1 : 0.85,
                  }}
                />
              </div>

              {/* Month label */}
              <span
                style={{
                  position: 'absolute',
                  bottom: '-24px',
                  fontSize: '11px',
                  color: isHovered ? 'var(--text-main)' : 'var(--text-dim)',
                  fontWeight: isHovered ? 600 : 400,
                  whiteSpace: 'nowrap',
                }}
              >
                {item.month.slice(5)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
