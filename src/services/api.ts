import type {
  AgentExecutionTrace,
  ApprovalRecord,
  AuditEvent,
  BlastRadiusReport,
  DashboardMetrics,
  DemoScenario,
  DocumentRecord,
  IncidentRecord,
  IncidentExplanationResponse,
  IncidentReplayResponse,
  InvestigationReport,
  RetrievalResponse,
  SelfEvaluationReport,
  ServiceTopology,
  TicketRecord,
  UserInfo,
} from '../types/ops';

const API_BASE = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '';

export function buildWsUrl(token: string): string {
  const envWs = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_WS_BASE_URL;
  if (envWs) {
    return `${envWs.replace(/\/$/, '')}/ws/events?token=${encodeURIComponent(token)}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/events?token=${encodeURIComponent(token)}`;
}

async function apiFetch<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail =
      res.status >= 500
        ? `Service temporarily unavailable (${res.status}). Please verify the backend API is running.`
        : `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (typeof errJson?.detail === 'string' && errJson.detail.trim()) {
        detail = errJson.detail;
      } else if (Array.isArray(errJson?.detail) && errJson.detail.length > 0) {
        detail = errJson.detail
          .map((item: { loc?: unknown[]; msg?: string }) => {
            const field = Array.isArray(item.loc) ? String(item.loc[item.loc.length - 1] || '') : '';
            return field ? `${field}: ${item.msg || 'Invalid value'}` : item.msg || 'Invalid input';
          })
          .join('; ');
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export const opsApi = {
  login: (username: string, password: string) =>
    apiFetch<{ access_token: string; expires_in_seconds: number; user: UserInfo }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  me: (token: string) => apiFetch<UserInfo>('/api/auth/me', {}, token),

  getMetrics: (token: string) => apiFetch<DashboardMetrics>('/api/dashboard/metrics', {}, token),

  getIncidents: (token: string) =>
    apiFetch<{ incidents: IncidentRecord[]; reports: Record<string, InvestigationReport[]> }>(
      '/api/incidents',
      {},
      token,
    ),

  createIncident: (
    token: string,
    payload: {
      service: string;
      severity?: string;
      description: string;
      logs: string[];
      simulated?: boolean;
      auto_investigate?: boolean;
    },
  ) =>
    apiFetch<{ incident: IncidentRecord; report: InvestigationReport | null }>(
      '/api/incidents',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  ingestLogFile: (token: string, file: File, service: string) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('service', service);
    return apiFetch<{ incident: IncidentRecord; report: InvestigationReport }>(
      '/api/incidents/ingest-log',
      { method: 'POST', body: fd },
      token,
    );
  },

  reinvestigate: (token: string, incidentId: string) =>
    apiFetch<InvestigationReport>(
      `/api/incidents/${encodeURIComponent(incidentId)}/investigate`,
      { method: 'POST' },
      token,
    ),

  getTickets: (token: string) => apiFetch<{ tickets: TicketRecord[] }>('/api/tickets', {}, token),

  getDocuments: (token: string) =>
    apiFetch<{ documents: DocumentRecord[]; total_chunks: number; embedding_backend: string }>(
      '/api/knowledge/documents',
      {},
      token,
    ),

  uploadDocument: (token: string, file: File, serviceTag: string, category: string) => {
    const fd = new FormData();
    fd.append('file', file);
    if (serviceTag) fd.append('service_tag', serviceTag);
    fd.append('category', category);
    return apiFetch<DocumentRecord>('/api/knowledge/upload', { method: 'POST', body: fd }, token);
  },

  searchKnowledge: (token: string, query: string, topK = 5, serviceFilter?: string) =>
    apiFetch<RetrievalResponse>(
      '/api/knowledge/search',
      {
        method: 'POST',
        body: JSON.stringify({
          query,
          top_k: topK,
          service_filter: serviceFilter || null,
        }),
      },
      token,
    ),

  getTopology: (token: string) => apiFetch<ServiceTopology>('/api/topology', {}, token),

  updateTopology: (token: string, topology: ServiceTopology) =>
    apiFetch<ServiceTopology>(
      '/api/topology',
      { method: 'PUT', body: JSON.stringify(topology) },
      token,
    ),

  getBlastRadius: (token: string, incidentId: string) =>
    apiFetch<BlastRadiusReport>(`/api/topology/blast-radius/${encodeURIComponent(incidentId)}`, {}, token),

  getApprovals: (token: string) =>
    apiFetch<{ approvals: ApprovalRecord[]; evaluations: Record<string, SelfEvaluationReport[]> }>(
      '/api/approvals',
      {},
      token,
    ),

  decideApproval: (
    token: string,
    approvalId: string,
    decision: 'approve' | 'reject' | 'request_changes',
    comment: string,
    simulateVerificationFailure = false,
  ) =>
    apiFetch<{ approval: ApprovalRecord; evaluation: SelfEvaluationReport | null; reopened: boolean }>(
      `/api/approvals/${encodeURIComponent(approvalId)}/decide`,
      {
        method: 'POST',
        body: JSON.stringify({
          decision,
          comment,
          simulate_verification_failure: simulateVerificationFailure,
        }),
      },
      token,
    ),

  getTraces: (token: string) => apiFetch<{ traces: AgentExecutionTrace[] }>('/api/traces', {}, token),

  getReplay: (token: string, incidentId: string) =>
    apiFetch<IncidentReplayResponse>(`/api/replay/${encodeURIComponent(incidentId)}`, {}, token),

  getExplanation: (token: string, incidentId: string) =>
    apiFetch<IncidentExplanationResponse>(
      `/api/incidents/${encodeURIComponent(incidentId)}/explain`,
      {},
      token,
    ),

  getAudit: (token: string) => apiFetch<{ events: AuditEvent[] }>('/api/audit', {}, token),

  getDemoScenarios: (token: string) =>
    apiFetch<{ scenarios: DemoScenario[] }>('/api/demo/scenarios', {}, token),

  triggerDemoScenario: (token: string, key: string) =>
    apiFetch<{ scenario_key: string; incident: IncidentRecord; report: InvestigationReport }>(
      `/api/demo/scenarios/${encodeURIComponent(key)}/trigger`,
      { method: 'POST' },
      token,
    ),

  triggerStreamBurst: (token: string) =>
    apiFetch<{ status: string; events_queued: number }>(
      '/api/demo/stream-burst',
      { method: 'POST' },
      token,
    ),

  getRuntimeSettings: (token: string) =>
    apiFetch<Record<string, unknown>>('/api/settings/runtime', {}, token),

  resetMemory: (token: string) =>
    apiFetch<{ status: string }>('/api/settings/reset-memory', { method: 'POST' }, token),
};
