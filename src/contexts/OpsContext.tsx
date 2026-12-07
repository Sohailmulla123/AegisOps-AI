import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { buildWsUrl, opsApi } from '../services/api';
import { useAuth } from './AuthContext';
import type {
  AgentExecutionTrace,
  ApprovalRecord,
  AuditEvent,
  DashboardMetrics,
  DemoScenario,
  DocumentRecord,
  IncidentRecord,
  InvestigationReport,
  SelfEvaluationReport,
  ServiceTopology,
  TicketRecord,
} from '../types/ops';

export interface ToastNotice {
  id: string;
  kind: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
}

interface OpsContextValue {
  metrics: DashboardMetrics | null;
  incidents: IncidentRecord[];
  reportsByIncident: Record<string, InvestigationReport[]>;
  tickets: TicketRecord[];
  documents: DocumentRecord[];
  embeddingBackend: string;
  topology: ServiceTopology | null;
  approvals: ApprovalRecord[];
  evaluationsByIncident: Record<string, SelfEvaluationReport[]>;
  traces: AgentExecutionTrace[];
  auditEvents: AuditEvent[];
  demoScenarios: DemoScenario[];
  selectedIncidentId: string | null;
  setSelectedIncidentId: (id: string | null) => void;
  wsConnected: boolean;
  initialLoading: boolean;
  refreshAll: () => Promise<void>;
  toasts: ToastNotice[];
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const OpsContext = createContext<OpsContextValue | null>(null);

export const OpsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [reportsByIncident, setReportsByIncident] = useState<Record<string, InvestigationReport[]>>({});
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [embeddingBackend, setEmbeddingBackend] = useState<string>('');
  const [topology, setTopology] = useState<ServiceTopology | null>(null);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [evaluationsByIncident, setEvaluationsByIncident] = useState<Record<string, SelfEvaluationReport[]>>({});
  const [traces, setTraces] = useState<AgentExecutionTrace[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [demoScenarios, setDemoScenarios] = useState<DemoScenario[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const refreshTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastNotice, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      window.setTimeout(() => dismissToast(id), 5500);
    },
    [dismissToast],
  );

  const refreshAll = useCallback(async () => {
    if (!token) return;
    try {
      const [m, incRes, tktRes, docRes, topo, aprRes, trRes, audRes, demoRes] = await Promise.all([
        opsApi.getMetrics(token),
        opsApi.getIncidents(token),
        opsApi.getTickets(token),
        opsApi.getDocuments(token),
        opsApi.getTopology(token),
        opsApi.getApprovals(token),
        opsApi.getTraces(token),
        opsApi.getAudit(token),
        opsApi.getDemoScenarios(token),
      ]);
      setMetrics(m);
      setIncidents(incRes.incidents);
      setReportsByIncident(incRes.reports);
      setTickets(tktRes.tickets);
      setDocuments(docRes.documents);
      setEmbeddingBackend(docRes.embedding_backend);
      setTopology(topo);
      setApprovals(aprRes.approvals);
      setEvaluationsByIncident(aprRes.evaluations);
      setTraces(trRes.traces);
      setAuditEvents(audRes.events);
      setDemoScenarios(demoRes.scenarios);

      setSelectedIncidentId((prev) => {
        if (prev && incRes.incidents.some((i) => i.incident_id === prev)) return prev;
        return incRes.incidents[0]?.incident_id || null;
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Sync Error',
        message: err instanceof Error ? err.message : 'Unable to synchronize platform state.',
      });
    }
  }, [token, pushToast]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      refreshAll();
    }, 180);
  }, [refreshAll]);

  useEffect(() => {
    if (!token || !user) return;
    setInitialLoading(true);
    refreshAll().finally(() => setInitialLoading(false));
  }, [token, user, refreshAll]);

  useEffect(() => {
    if (!token || !user) {
      setWsConnected(false);
      return;
    }

    let ws: WebSocket | null = null;
    let reconnectTimeout: number | null = null;
    let closedByCleanup = false;

    const connect = () => {
      try {
        ws = new WebSocket(buildWsUrl(token));
      } catch {
        setWsConnected(false);
        return;
      }

      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          const etype: string = msg.event_type || '';
          const payload = msg.payload || {};

          if (etype === 'agent.trace_updated' && payload.trace_id) {
            setTraces((prev) => {
              const without = prev.filter((t) => t.trace_id !== payload.trace_id);
              return [payload as AgentExecutionTrace, ...without].slice(0, 200);
            });
          } else if (etype === 'incident.ingested' && payload.incident_id) {
            setIncidents((prev) => {
              const without = prev.filter((i) => i.incident_id !== payload.incident_id);
              return [payload as IncidentRecord, ...without];
            });
            setSelectedIncidentId((prev) => prev || payload.incident_id);
            pushToast({
              kind: 'info',
              title: 'Live Signal Ingested',
              message: `${payload.incident_id} on ${payload.service} (${payload.severity})`,
            });
          } else if (etype === 'investigation.completed' && payload.incident_id) {
            pushToast({
              kind: 'success',
              title: 'ADK Investigation Complete',
              message: `${payload.incident_id} analyzed (confidence ${Math.round((payload.final_confidence || 0) * 100)}%)`,
            });
          } else if (etype === 'evaluation.completed') {
            pushToast({
              kind: payload.overall_passed ? 'success' : 'warning',
              title: payload.overall_passed ? 'Verification Passed' : 'Verification Failed — Reopened',
              message: payload.summary || 'Self-evaluation finished.',
            });
          } else if (etype === 'knowledge.document_indexed') {
            pushToast({
              kind: 'success',
              title: 'Knowledge Indexed',
              message: `'${payload.filename}' (${payload.chunk_count} chunks) is now searchable.`,
            });
          }

          if (etype !== 'system.connected' && etype !== 'system.pong') {
            scheduleRefresh();
          }
        } catch {
          // ignore malformed ws message
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByCleanup) {
          reconnectTimeout = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => {
        setWsConnected(false);
      };
    };

    connect();
    const pingInterval = window.setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send('ping');
      }
    }, 25000);

    return () => {
      closedByCleanup = true;
      window.clearInterval(pingInterval);
      if (reconnectTimeout !== null) window.clearTimeout(reconnectTimeout);
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
      if (ws) ws.close();
    };
  }, [token, user, pushToast, scheduleRefresh]);

  return (
    <OpsContext.Provider
      value={{
        metrics,
        incidents,
        reportsByIncident,
        tickets,
        documents,
        embeddingBackend,
        topology,
        approvals,
        evaluationsByIncident,
        traces,
        auditEvents,
        demoScenarios,
        selectedIncidentId,
        setSelectedIncidentId,
        wsConnected,
        initialLoading,
        refreshAll,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </OpsContext.Provider>
  );
};

export function useOps(): OpsContextValue {
  const ctx = useContext(OpsContext);
  if (!ctx) throw new Error('useOps must be used inside OpsProvider');
  return ctx;
}
