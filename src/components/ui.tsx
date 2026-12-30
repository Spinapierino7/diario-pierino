import React from 'react';
import { X } from 'lucide-react';

export const SectionHeader: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, action }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-borderc pb-4 mb-6">
    <div>
      {eyebrow && (
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted font-medium mb-1">
          {eyebrow}
        </p>
      )}
      <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink leading-tight">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-muted mt-1 max-w-2xl">{subtitle}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="card-paper p-8 text-center flex flex-col items-center justify-center gap-2 border-dashed">
    {icon && <div className="text-muted mb-1 opacity-75">{icon}</div>}
    <h3 className="font-editorial text-xl font-semibold text-ink">{title}</h3>
    <p className="text-sm text-muted max-w-md">{description}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  color?: string;
  variant?: 'neutral' | 'sage' | 'danger' | 'accent';
  className?: string;
}> = ({ children, color, variant = 'neutral', className = '' }) => {
  if (color) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${className}`}
        style={{
          color,
          borderColor: `${color}45`,
          backgroundColor: `${color}16`,
        }}
      >
        {children}
      </span>
    );
  }
  const map = {
    neutral: 'bg-surface-2 text-muted border-borderc',
    sage: 'bg-sage-soft text-sage border-sage/30',
    danger: 'bg-danger-soft text-danger border-danger/30',
    accent: 'bg-accent-soft text-accent border-accent/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${map[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`card-paper w-full ${maxWidth} max-h-[90vh] overflow-y-auto p-5 animate-page`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-borderc pb-3 mb-4">
          <h3 className="font-editorial text-2xl font-semibold text-ink">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-2 text-muted hover:text-ink"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const ProgressBar: React.FC<{
  value: number;
  color?: string;
  height?: string;
}> = ({ value, color = 'var(--sage)', height = 'h-2' }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={`w-full ${height} rounded-full bg-surface-2 overflow-hidden`}>
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
};

/* Pequeño ícono SVG sutil de mate argentino */
export const MateIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
    <path d="M14.5 9.5L18 3" strokeLinecap="round" />
    <path d="M7.5 10h9c0 5-1.5 9.5-4.5 9.5S7.5 15 7.5 10z" strokeLinejoin="round" />
    <path d="M6.8 10h10.4" strokeLinecap="round" />
  </svg>
);
