import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Radio,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import {
  Card,
  EmptyState,
  SeverityBadge,
  SimulatedBadge,
  SkeletonRows,
  StatCard,
  StatusBadge,
} from '../components/ui';
import type { NavKey } from '../layouts/AppShell';

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#9B3B36',
  high: '#B85D2A',
  medium: '#A67B2E',
  low: '#3F6E4C',
  info: '#765545',
};

export const OverviewPage: React.FC<{ onNavigate: (nav: NavKey) => void }> = ({ onNavigate }) => {
  const { token, hasPermission } = useAuth();
  const {
    metrics,
    incidents,
    demoScenarios,
    auditEvents,
    initialLoading,
    setSelectedIncidentId,
    pushToast,
    refreshAll,
  } = useOps();
  const [runningScenario, setRunningScenario] = useState<string | null>(null);
  const [streamBusy, setStreamBusy] = useState(false);

  const canTriggerDemo = hasPermission('demo:trigger');

  const handleTriggerScenario = async (key: string) => {
    if (!token || !canTriggerDemo) return;
    setRunningScenario(key);
    try {
      const res = await opsApi.triggerDemoScenario(token, key);
      setSelectedIncidentId(res.incident.incident_id);
      await refreshAll();
      pushToast({
        kind: 'success',
        title: 'Demo Scenario Executed',
        message: `${res.incident.incident_id} processed through all 7 Google ADK agents.`,
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Scenario Failed',
        message: err instanceof Error ? err.message : 'Could not run scenario.',
      });
    } finally {
      setRunningScenario(null);
    }
  };

  const handleStreamBurst = async () => {
    if (!token || !canTriggerDemo) return;
    setStreamBusy(true);
    try {
      await opsApi.triggerStreamBurst(token);
      pushToast({
        kind: 'info',
        title: 'Simulated Live Stream Started',
        message: 'Incoming events will stream into the command center over WebSockets.',
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Stream Failed',
        message: err instanceof Error ? err.message : 'Unable to start simulated stream.',
      });
    } finally {
      setStreamBusy(false);
    }
  };

  if (initialLoading && !metrics) {
    return <SkeletonRows count={6} />;
  }

  const severityChartData = metrics
    ? Object.entries(metrics.severity_distribution).map(([name, count]) => ({
        name: name.toUpperCase(),
        key: name,
        count,
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">Live Operations Command Center</h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            All metrics calculated live from volatile in-memory state — zero database, zero hardcoded KPIs.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {canTriggerDemo && (
            <button
              onClick={handleStreamBurst}
              disabled={streamBusy}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EAE0D2] hover:bg-[#DED0C0] text-[#4A3028] border border-[#DED0C0] text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <Radio className="w-3.5 h-3.5" />
              {streamBusy ? 'Streaming...' : 'Simulate Live Signal Stream'}
            </button>
          )}
          <button
            onClick={() => onNavigate('incidents')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Ingest Incident
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Incidents"
          value={metrics?.total_incidents ?? 0}
          hint={`${metrics?.duplicate_incidents ?? 0} duplicates filtered`}
          icon={<ShieldAlert className="w-5 h-5" />}
        />
        <StatCard
          label="Critical Incidents"
          value={metrics?.critical_incidents ?? 0}
          hint="P1 immediate triage"
          icon={<Flame className="w-5 h-5" />}
          accent="critical"
        />
        <StatCard
          label="Active Investigations"
          value={metrics?.active_investigations ?? 0}
          hint={`${metrics?.reopened_incidents ?? 0} reopened`}
          icon={<Bot className="w-5 h-5" />}
          accent="warning"
        />
        <StatCard
          label="Resolved Incidents"
          value={metrics?.resolved_incidents ?? 0}
          hint="Verified by Self-Eval"
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent="success"
        />
        <StatCard
          label="Pending Approvals"
          value={metrics?.pending_approvals ?? 0}
          hint="Human-in-the-loop gate"
          icon={<AlertOctagon className="w-5 h-5" />}
          accent="warning"
        />
        <StatCard
          label="Avg Investigation"
          value={`${metrics?.average_investigation_duration_ms ?? 0} ms`}
          hint="7-agent ADK pipeline"
          icon={<Clock className="w-5 h-5" />}
        />
      </div>

      {/* Charts + Service Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-1">
          <h3 className="text-sm font-semibold text-[#2C1E1A] mb-1">
            Incident Severity Distribution
          </h3>
          <p className="text-xs text-[#806F63] mb-4">Calculated dynamically across active & resolved incidents</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE0D2" />
                <XAxis dataKey="name" tick={{ fill: '#806F63', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#806F63', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFDF9',
                    borderColor: '#DED0C0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {severityChartData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={SEVERITY_COLORS[entry.key] || '#765545'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#2C1E1A]">Service Health Overview</h3>
              <p className="text-xs text-[#806F63]">
                Derived from unresolved incidents mapped onto enterprise topology
              </p>
            </div>
            <button
              onClick={() => onNavigate('dependencies')}
              className="text-xs font-semibold text-[#765545] hover:text-[#4A3028]"
            >
              Inspect Topology &rarr;
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {(metrics?.service_health || []).map((svc) => (
              <div
                key={svc.service_id}
                className="p-3 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#2C1E1A] truncate">{svc.label}</p>
                  <p className="text-[11px] text-[#806F63]">{svc.owner_team}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                    svc.health === 'critical'
                      ? 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]'
                      : svc.health === 'degraded'
                      ? 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]'
                      : 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]'
                  }`}
                >
                  {svc.health}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Interactive Demonstration Mode Scenarios A-F */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#765545]" />
              Enterprise Demonstration Scenarios (Scenarios A–F)
            </h3>
            <p className="text-xs text-[#806F63] mt-0.5">
              Launch realistic end-to-end multi-agent incidents. All triggered events are clearly tagged as simulated.
            </p>
          </div>
          {!canTriggerDemo && (
            <span className="text-xs text-[#806F63] bg-[#EAE0D2] px-2.5 py-1 rounded-md">
              Viewer role: sign in as Operator or Admin to launch scenarios
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {demoScenarios.map((sc) => (
            <div
              key={sc.key}
              className="p-4 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="text-xs font-bold text-[#2C1E1A]">{sc.title}</h4>
                  <SimulatedBadge />
                </div>
                <p className="text-xs text-[#806F63]">{sc.subtitle}</p>
                <ul className="mt-2.5 space-y-1">
                  {sc.highlights.map((hl, idx) => (
                    <li key={idx} className="text-[11px] text-[#4A3028] flex items-start gap-1.5">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#765545] shrink-0" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => handleTriggerScenario(sc.key)}
                disabled={!canTriggerDemo || runningScenario !== null}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {runningScenario === sc.key ? 'Running ADK Pipeline...' : 'Launch Scenario'}
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Bottom Split: Live Activity Timeline + Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#2C1E1A]">Recent Incidents</h3>
            <button
              onClick={() => onNavigate('incidents')}
              className="text-xs font-semibold text-[#765545] hover:text-[#4A3028]"
            >
              View All &rarr;
            </button>
          </div>
          {incidents.length === 0 ? (
            <EmptyState
              icon={<ShieldAlert className="w-5 h-5" />}
              title="No Incidents Ingested Yet"
              description="Launch any Demo Scenario above or ingest a custom incident to watch the 7 Google ADK agents investigate live."
            />
          ) : (
            <div className="space-y-2.5">
              {incidents.slice(0, 5).map((inc) => (
                <button
                  key={inc.incident_id}
                  onClick={() => {
                    setSelectedIncidentId(inc.incident_id);
                    onNavigate('investigation');
                  }}
                  className="w-full text-left p-3 rounded-lg bg-[#FAF5EE] hover:bg-[#EAE0D2]/70 border border-[#DED0C0] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-[#4A3028]">
                        {inc.incident_id}
                      </span>
                      <SeverityBadge severity={inc.severity} />
                      <StatusBadge status={inc.status} />
                      {inc.simulated && <SimulatedBadge />}
                    </div>
                    <p className="text-xs text-[#30231F] mt-1 truncate">{inc.description}</p>
                  </div>
                  <span className="text-[11px] font-mono text-[#806F63] shrink-0">{inc.service}</span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#2C1E1A]">Live Activity & Agent Feed</h3>
            <button
              onClick={() => onNavigate('audit')}
              className="text-xs font-semibold text-[#765545] hover:text-[#4A3028]"
            >
              Full Audit &rarr;
            </button>
          </div>
          {auditEvents.length === 0 ? (
            <EmptyState
              icon={<Activity className="w-5 h-5" />}
              title="Awaiting Operational Activity"
              description="Live ingestion, RAG indexing, agent transitions, and approvals appear here automatically."
            />
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {auditEvents.slice(0, 8).map((ev) => (
                <div
                  key={ev.event_id}
                  className="p-3 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#2C1E1A]">{ev.summary}</p>
                    <p className="text-[11px] text-[#806F63] mt-0.5">
                      {ev.actor} ({ev.actor_role}) &middot; {new Date(ev.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#EAE0D2] text-[#4A3028] shrink-0">
                    {ev.event_type}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
