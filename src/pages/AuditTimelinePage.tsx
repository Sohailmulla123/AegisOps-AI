import React, { useState } from 'react';
import { History, Search } from 'lucide-react';
import { useOps } from '../contexts/OpsContext';
import { Card, EmptyState } from '../components/ui';

export const AuditTimelinePage: React.FC = () => {
  const { auditEvents } = useOps();
  const [filter, setFilter] = useState('');

  const filtered = auditEvents.filter((ev) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.summary.toLowerCase().includes(q) ||
      ev.actor.toLowerCase().includes(q) ||
      ev.event_type.toLowerCase().includes(q) ||
      (ev.incident_id || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">Immutable In-Memory Audit Timeline</h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            Every ingestion, indexing, agent evaluation, RBAC approval, and remediation action recorded chronologically.
          </p>
        </div>
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-[#A58D79] absolute left-3 top-2.5" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search audit events..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" />}
          title="No Audit Events Recorded"
          description="Operational actions will populate the audit log automatically."
        />
      ) : (
        <Card className="p-5">
          <div className="space-y-3">
            {filtered.map((ev) => (
              <div
                key={ev.event_id}
                className="p-3.5 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#EAE0D2] text-[#4A3028] font-mono text-[11px] font-semibold">
                      {ev.event_type}
                    </span>
                    {ev.incident_id && (
                      <span className="font-mono text-xs text-[#765545]">{ev.incident_id}</span>
                    )}
                    <span className="text-xs font-semibold text-[#2C1E1A]">
                      {ev.actor} ({ev.actor_role})
                    </span>
                  </div>
                  <p className="text-xs text-[#30231F]">{ev.summary}</p>
                </div>
                <span className="text-[11px] font-mono text-[#806F63]">
                  {new Date(ev.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
