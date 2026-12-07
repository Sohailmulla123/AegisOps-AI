import React, { useState } from 'react';
import { FileCode2, FileUp, PlusCircle, Search, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import { Card, EmptyState, SeverityBadge, SimulatedBadge, StatusBadge } from '../components/ui';
import type { NavKey } from '../layouts/AppShell';

export const LiveIncidentsPage: React.FC<{ onNavigate: (nav: NavKey) => void }> = ({ onNavigate }) => {
  const { token, hasPermission } = useAuth();
  const { incidents, setSelectedIncidentId, pushToast, refreshAll } = useOps();
  const canWrite = hasPermission('incidents:write');

  const [mode, setMode] = useState<'form' | 'json' | 'log'>('form');
  const [service, setService] = useState('payment-service');
  const [severity, setSeverity] = useState('high');
  const [description, setDescription] = useState('');
  const [logsText, setLogsText] = useState('');
  const [jsonInput, setJsonInput] = useState(
    JSON.stringify(
      {
        service: 'payment-service',
        severity: 'critical',
        description: 'Payment requests failing with HikariPool connection timeout',
        logs: [
          'ERROR payment-service HikariPool-1 - Connection is not available',
          'ERROR checkout-service HTTP 500 from payment-service /v1/charges',
        ],
        metadata: { region: 'us-east-1', env: 'prod' },
      },
      null,
      2,
    ),
  );
  const [logFile, setLogFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !canWrite) return;
    setSubmitting(true);
    try {
      const logs = logsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const res = await opsApi.createIncident(token, {
        service,
        severity,
        description,
        logs,
        auto_investigate: true,
      });
      setSelectedIncidentId(res.incident.incident_id);
      setDescription('');
      setLogsText('');
      await refreshAll();
      pushToast({
        kind: 'success',
        title: 'Incident Ingested & Investigated',
        message: `${res.incident.incident_id} processed.`,
      });
      onNavigate('investigation');
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Ingestion Failed',
        message: err instanceof Error ? err.message : 'Unable to ingest incident.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJsonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !canWrite) return;
    setSubmitting(true);
    try {
      const parsed = JSON.parse(jsonInput);
      const res = await opsApi.createIncident(token, {
        service: parsed.service,
        severity: parsed.severity,
        description: parsed.description,
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        auto_investigate: true,
      });
      setSelectedIncidentId(res.incident.incident_id);
      await refreshAll();
      pushToast({
        kind: 'success',
        title: 'JSON Event Ingested',
        message: `${res.incident.incident_id} processed.`,
      });
      onNavigate('investigation');
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Invalid JSON Payload',
        message: err instanceof Error ? err.message : 'Check JSON structure.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !canWrite || !logFile) return;
    setSubmitting(true);
    try {
      const res = await opsApi.ingestLogFile(token, logFile, service);
      setSelectedIncidentId(res.incident.incident_id);
      setLogFile(null);
      await refreshAll();
      pushToast({
        kind: 'success',
        title: 'Log File Ingested',
        message: `${res.incident.incident_id} extracted from '${logFile.name}'.`,
      });
      onNavigate('investigation');
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Log Upload Failed',
        message: err instanceof Error ? err.message : 'Could not parse log file.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = incidents.filter((inc) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      inc.incident_id.toLowerCase().includes(q) ||
      inc.service.toLowerCase().includes(q) ||
      inc.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#2C1E1A]">Live Incidents & Ingestion Engine</h2>
        <p className="text-xs text-[#806F63] mt-0.5">
          Ingest incidents via structured form, raw JSON event payload, or crash log upload.
        </p>
      </div>

      {/* Ingestion Panel */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex rounded-lg bg-[#EAE0D2] p-1 border border-[#DED0C0]">
            {[
              { id: 'form', label: 'Manual Incident', icon: <PlusCircle className="w-3.5 h-3.5" /> },
              { id: 'json', label: 'JSON Event Payload', icon: <FileCode2 className="w-3.5 h-3.5" /> },
              { id: 'log', label: 'Log File Upload', icon: <FileUp className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as 'form' | 'json' | 'log')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  mode === tab.id
                    ? 'bg-[#4A3028] text-[#FFFDF9]'
                    : 'text-[#4A3028] hover:bg-[#DED0C0]/60'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
          {!canWrite && (
            <span className="text-xs text-[#9B3B36] bg-[#F7E8E6] px-2.5 py-1 rounded">
              Read-only Viewer role cannot ingest incidents.
            </span>
          )}
        </div>

        {mode === 'form' && (
          <form onSubmit={handleManualSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#806F63] mb-1">Affected Service</label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-sm"
              >
                {[
                  'payment-service',
                  'api-gateway',
                  'checkout-service',
                  'auth-service',
                  'order-service',
                  'payment-database',
                  'fraud-engine',
                  'notification-service',
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#806F63] mb-1">Initial Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-sm"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#806F63] mb-1">Incident Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Payment requests failing with HTTP 500 after traffic spike"
                className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-sm"
                required
                minLength={5}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#806F63] mb-1">
                Operational Logs (one line per log entry)
              </label>
              <textarea
                rows={3}
                value={logsText}
                onChange={(e) => setLogsText(e.target.value)}
                placeholder="ERROR payment-service HikariPool-1 - Connection is not available..."
                className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs font-mono"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={!canWrite || submitting}
                className="px-4 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Ingesting & Running 7 ADK Agents...' : 'Ingest & Investigate Incident'}
              </button>
            </div>
          </form>
        )}

        {mode === 'json' && (
          <form onSubmit={handleJsonSubmit} className="space-y-3">
            <textarea
              rows={8}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs font-mono"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!canWrite || submitting}
                className="px-4 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Processing JSON...' : 'Ingest JSON Event'}
              </button>
            </div>
          </form>
        )}

        {mode === 'log' && (
          <form onSubmit={handleLogUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#806F63] mb-1">Default Service Hint</label>
                <input
                  type="text"
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#806F63] mb-1">Select .log or .txt File</label>
                <input
                  type="file"
                  accept=".log,.txt"
                  onChange={(e) => setLogFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-[#4A3028] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#EAE0D2] file:text-[#4A3028] file:font-semibold"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!canWrite || !logFile || submitting}
                className="px-4 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Parsing Log File...' : 'Upload & Investigate Log'}
              </button>
            </div>
          </form>
        )}
      </Card>

      {/* Incident Registry Table */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-[#2C1E1A]">
            In-Memory Incident Registry ({filtered.length})
          </h3>
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-[#A58D79] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter incidents..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="w-5 h-5" />}
            title="No Matching Incidents"
            description="Create an incident above or trigger a demonstration scenario from the Overview dashboard."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DED0C0] text-[11px] uppercase tracking-wider text-[#806F63]">
                  <th className="py-2.5 px-3">Incident ID</th>
                  <th className="py-2.5 px-3">Service</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Ticket</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0D2] text-xs">
                {filtered.map((inc) => (
                  <tr key={inc.incident_id} className="hover:bg-[#FAF5EE]">
                    <td className="py-3 px-3 font-mono font-semibold text-[#4A3028] whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {inc.incident_id}
                        {inc.simulated && <SimulatedBadge />}
                      </div>
                      {inc.duplicate_of && (
                        <p className="text-[10px] text-[#806F63] mt-0.5">
                          Duplicate of {inc.duplicate_of}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#30231F]">{inc.service}</td>
                    <td className="py-3 px-3">
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="py-3 px-3 font-mono text-[#765545]">{inc.ticket_id || '—'}</td>
                    <td className="py-3 px-3 max-w-md truncate text-[#30231F]">{inc.description}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => {
                          setSelectedIncidentId(inc.incident_id);
                          onNavigate('investigation');
                        }}
                        className="px-3 py-1 rounded-md bg-[#EAE0D2] hover:bg-[#DED0C0] text-[#4A3028] font-semibold"
                      >
                        Inspect AI
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
