import React from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import type { ToastNotice } from '../contexts/OpsContext';

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  const s = (severity || 'info').toLowerCase();
  const styles: Record<string, string> = {
    critical: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]',
    high: 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]',
    medium: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]',
    low: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    info: 'bg-[#EFE7DC] text-[#6E5649] border-[#D8C9B8]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide border ${
        styles[s] || styles.info
      }`}
    >
      {s}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const st = (status || 'open').toLowerCase();
  const styles: Record<string, string> = {
    open: 'bg-[#EFE7DC] text-[#4A3028] border-[#DED0C0]',
    investigating: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]',
    running: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]',
    awaiting_approval: 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]',
    pending: 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]',
    pending_approval: 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]',
    remediating: 'bg-[#EFE7DC] text-[#765545] border-[#D5C3B0]',
    resolved: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    verified: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    verified_resolved: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    completed: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    executed: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    simulated: 'bg-[#EAE0D2] text-[#4A3028] border-[#C9B5A0]',
    proposed: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]',
    ingested: 'bg-[#EFE7DC] text-[#4A3028] border-[#DED0C0]',
    indexed: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
    reopened: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]',
    failed: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]',
    rejected: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]',
    duplicate: 'bg-[#EAE0D2] text-[#806F63] border-[#D5C5B4]',
    closed_duplicate: 'bg-[#EAE0D2] text-[#806F63] border-[#D5C5B4]',
    changes_requested: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${
        styles[st] || styles.open
      }`}
    >
      {st.replace(/_/g, ' ')}
    </span>
  );
};

export const SimulatedBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAE0D2] text-[#765545] border border-[#DED0C0] text-[11px] font-medium">
    <Sparkles className="w-3 h-3" />
    SIMULATED
  </span>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`bg-[#FFFDF9] border border-[#DED0C0] rounded-xl shadow-card ${className}`}
  >
    {children}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  accent?: 'default' | 'critical' | 'warning' | 'success';
}> = ({ label, value, hint, icon, accent = 'default' }) => {
  const accentColors = {
    default: 'text-[#4A3028] bg-[#EAE0D2]',
    critical: 'text-[#9B3B36] bg-[#F7E8E6]',
    warning: 'text-[#B85D2A] bg-[#F9EDE3]',
    success: 'text-[#3F6E4C] bg-[#E7F0E9]',
  };
  return (
    <Card className="p-4 transition-transform duration-150 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#806F63]">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-[#2C1E1A] tabular-nums">{value}</p>
          {hint && <p className="mt-1 text-xs text-[#806F63]">{hint}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${accentColors[accent]}`}>{icon}</div>
      </div>
    </Card>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-[#DED0C0] rounded-xl bg-[#FAF5EE]">
    <div className="p-3 rounded-full bg-[#EAE0D2] text-[#4A3028] mb-3">{icon}</div>
    <h3 className="text-sm font-semibold text-[#2C1E1A]">{title}</h3>
    <p className="mt-1 text-xs text-[#806F63] max-w-md">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SkeletonRows: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="h-14 rounded-lg bg-[#EAE0D2]/60 border border-[#DED0C0]/60" />
    ))}
  </div>
);

export const ToastStack: React.FC<{
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-[#3F6E4C] shrink-0" />,
          warning: <AlertCircle className="w-4 h-4 text-[#B85D2A] shrink-0" />,
          error: <AlertCircle className="w-4 h-4 text-[#9B3B36] shrink-0" />,
          info: <Info className="w-4 h-4 text-[#4A3028] shrink-0" />,
        };
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#DED0C0] shadow-lg"
          >
            {iconMap[t.kind]}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#2C1E1A]">{t.title}</p>
              <p className="text-xs text-[#806F63] mt-0.5 break-words">{t.message}</p>
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-[#806F63] hover:text-[#30231F]"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
