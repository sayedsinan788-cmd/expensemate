import React from 'react';

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  options,
  id,
  className = '',
  style,
  ...props
}) => {
  const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      {label && (
        <label
          htmlFor={selectId}
          style={{
            fontSize: '13px',
            fontWeight: 500,
            color: error ? 'var(--expense-color)' : 'var(--text-muted)',
          }}
        >
          {label}
        </label>
      )}

      <select
        id={selectId}
        style={{
          width: '100%',
          padding: '10px 14px',
          fontSize: '14px',
          backgroundColor: 'var(--bg-input)',
          border: `1px solid ${error ? 'var(--expense-color)' : 'var(--border-subtle)'}`,
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-main)',
          outline: 'none',
          cursor: 'pointer',
          ...style,
        }}
        className={`select-field ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            style={{ backgroundColor: 'var(--bg-card-solid)', color: 'var(--text-main)' }}
          >
            {opt.label}
          </option>
        ))}
      </select>

      {error && (
        <span style={{ fontSize: '12px', color: 'var(--expense-color)', marginTop: '2px' }}>
          {error}
        </span>
      )}
    </div>
  );
};
