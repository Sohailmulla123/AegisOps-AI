import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../src/App';

describe('Enterprise Autonomous AI Operations Platform UI', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders login page with RBAC demo accounts and authenticates into 10-section command center', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            username: 'admin',
            full_name: 'Elena Vance (Principal SRE Admin)',
            role: 'Administrator',
            permissions: ['incidents:read', 'incidents:write', 'demo:trigger', 'approvals:decide'],
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/auth/login')) {
        return new Response(
          JSON.stringify({
            access_token: 'mock-jwt-token',
            expires_in_seconds: 3600,
            user: {
              username: 'admin',
              full_name: 'Elena Vance (Principal SRE Admin)',
              role: 'Administrator',
              permissions: ['incidents:read', 'incidents:write', 'demo:trigger', 'approvals:decide'],
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/dashboard/metrics')) {
        return new Response(
          JSON.stringify({
            total_incidents: 3,
            critical_incidents: 1,
            active_investigations: 0,
            resolved_incidents: 1,
            pending_approvals: 1,
            reopened_incidents: 0,
            duplicate_incidents: 0,
            average_investigation_duration_ms: 42.5,
            severity_distribution: { critical: 1, high: 1, medium: 1, low: 0, info: 0 },
            status_distribution: { awaiting_approval: 1, resolved: 1, open: 1 },
            service_health: [
              {
                service_id: 'payment-service',
                label: 'Payment Service',
                tier: 'service',
                health: 'critical',
                active_incidents: 1,
                owner_team: 'payments-eng',
              },
            ],
            active_agent_executions: [],
            memory_stats: {
              storage_mode: 'in_memory_only',
              persistence_warning: 'Volatile state resets on restart.',
              incidents_count: 3,
              tickets_count: 2,
              documents_count: 3,
              vector_chunks_count: 6,
              audit_events_count: 5,
              replay_events_count: 14,
              active_ws_clients: 1,
              estimated_memory_mb: 0.12,
              retention_limits: { max_incidents_in_memory: 500 },
            },
            ai_execution_mode: 'deterministic',
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/incidents/') && url.includes('/explain')) {
        return new Response(
          JSON.stringify({
            incident_id: 'INC-TEST01',
            service: 'payment-service',
            severity: 'critical',
            priority: 'P1',
            incident_status: 'resolved',
            simulated_incident: true,
            investigation_runs: 1,
            latest_report_id: 'REP-TEST01',
            business_view: {
              what_happened: 'An issue was reported on Payment Service (payment-service): Payment pool exhausted.',
              affected_service_summary: 'Primary service: Payment Service. Connected services at risk: Checkout Service.',
              affected_services: ['payment-service', 'checkout-service'],
              why_it_is_important: 'Rated CRITICAL severity (P1) affecting checkout.',
              evidence_found_summary: 'Agents verified 2 observed facts and matched 1 technical runbook.',
              suspected_root_cause: 'HikariCP connection pool exhaustion on payment-service.',
              why_solution_selected: 'Selected pool recycle aligned with payment-service-recovery-runbook.md.',
              what_solution_changes: 'Recycles stale connections and verifies SLO.',
              risks_summary: 'Assessed as HIGH risk with rollback ready.',
              risk_level: 'high',
              execution_reality: 'simulated_only',
              execution_reality_explanation: 'SIMULATED ONLY (NOT EXECUTED ON REAL INFRASTRUCTURE).',
              verification_status: 'passed',
              verification_explanation: 'Verification PASSED (3/3 health checks succeeded).',
            },
            lifecycle_stages: [
              { stage_key: 'proposed', label: 'Proposed', status: 'completed', plain_english_detail: 'AI proposed fix.' },
              { stage_key: 'approved', label: 'Approved', status: 'completed', plain_english_detail: 'Approved by admin.' },
              { stage_key: 'simulated', label: 'Simulated', status: 'completed', plain_english_detail: 'Dry-run completed.' },
              { stage_key: 'executed', label: 'Executed', status: 'not_applicable', plain_english_detail: 'Not executed on live infra.' },
              { stage_key: 'verified', label: 'Verified', status: 'completed', plain_english_detail: 'Passed all 3 checks.' },
              { stage_key: 'failed', label: 'Failed', status: 'not_applicable', plain_english_detail: 'No failures.' },
            ],
            agent_investigations: [
              {
                agent_name: 'TriageAgent',
                friendly_name: 'Triage & Priority Specialist',
                run_number: 1,
                status: 'completed',
                what_it_investigated: 'Checked severity and duplicates.',
                plain_english_finding: 'Assigned CRITICAL severity (P1).',
                duration_ms: 4.2,
                tools_used: ['check_duplicate_and_topology'],
                raw_output_summary: '{"priority":"P1"}',
              },
            ],
            why_ai_decided: {
              decision_summary: 'Grounded in observed pool logs and runbook match.',
              confidence_percent: 88,
              confidence_label: 'High Confidence',
              confidence_plain_english: '88% overall confidence with zero conflict penalty.',
              supporting_facts: ['ERROR payment-service HikariPool-1 timeout'],
              ai_inferences: ['Pool exhaustion triggered checkout 500s'],
              alternatives_considered: ['Transient burst traffic'],
              conflicting_signals_note: null,
              policy_audit_note: 'Evidence supports proposed remediation.',
              citations: [
                {
                  document_id: 'DOC-1',
                  filename: 'payment-service-recovery-runbook.md',
                  chunk_id: 'DOC-1-C1',
                  relevance_score: 0.91,
                  relevance_percent: 91,
                  excerpt: 'Drain stale idle connections via graceful pool recycle.',
                  why_it_mattered: 'Matched payment-service symptoms with 91% similarity.',
                },
              ],
              missing_knowledge_notice: null,
            },
            remediation_steps: [
              {
                step_number: 1,
                action_title: 'Graceful Connection Pool Recycle',
                original_command: 'opsctl remediate --service payment-service --mode simulated',
                plain_english_explanation: 'Simulates connection pool recycle safely.',
                expected_impact: 'Restores healthy throughput on payment-service.',
                is_destructive: false,
                simulated_only: true,
                execution_status: 'simulated',
                execution_status_label: 'Simulated Only (Dry-Run Completed — Never Executed on Live Infrastructure)',
                verification_result: 'passed',
                verification_detail: 'Verification Passed — HTTP 5xx dropped to 0.04%',
                rollback_strategy: 'Restore max_pool_size=20.',
              },
            ],
            decision_timeline: [
              {
                sequence_number: 1,
                timestamp: '2026-12-07T10:00:00Z',
                actor: 'TriageAgent',
                friendly_actor: 'Triage & Priority Specialist',
                stage: 'agent:TriageAgent',
                lifecycle_tag: 'investigating',
                business_summary: 'Triage & Priority Specialist finished its step.',
                technical_summary: '[agent:TriageAgent] (completed)',
                raw_payload: { duration_ms: 4.2 },
              },
            ],
            technical_view: {
              raw_logs: ['ERROR payment-service HikariPool-1 - Connection is not available'],
              simulated_execution_logs: ['[SIMULATED-EXEC] DRY-RUN opsctl remediate --service payment-service'],
              agent_traces: [],
              api_and_replay_events: [],
              audit_events: [],
              confidence_formula: '0.45*0.91 + 0.55*0.85',
              verification_checks: [],
              raw_incident_metadata: {},
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/incidents'))
        return new Response(
          JSON.stringify({
            incidents: [
              {
                incident_id: 'INC-TEST01',
                service: 'payment-service',
                severity: 'critical',
                priority: 'P1',
                category: 'database_pool',
                description: 'Payment pool exhausted.',
                timestamp: '2026-12-07T10:00:00Z',
                ingested_at: '2026-12-07T10:00:00Z',
                logs: ['ERROR payment-service HikariPool-1 - Connection is not available'],
                metadata: {},
                fingerprint: 'fp-test',
                status: 'resolved',
                simulated: true,
                affected_services: ['payment-service', 'checkout-service'],
                investigation_count: 1,
              },
            ],
            reports: {},
          }),
          { status: 200 },
        );
      if (url.includes('/api/tickets')) return new Response(JSON.stringify({ tickets: [] }), { status: 200 });
      if (url.includes('/api/knowledge/documents'))
        return new Response(JSON.stringify({ documents: [], total_chunks: 0, embedding_backend: 'numpy-ngram-projection-384d' }), { status: 200 });
      if (url.includes('/api/topology')) return new Response(JSON.stringify({ nodes: [], edges: [] }), { status: 200 });
      if (url.includes('/api/approvals')) return new Response(JSON.stringify({ approvals: [], evaluations: {} }), { status: 200 });
      if (url.includes('/api/traces')) return new Response(JSON.stringify({ traces: [] }), { status: 200 });
      if (url.includes('/api/audit')) return new Response(JSON.stringify({ events: [] }), { status: 200 });
      if (url.includes('/api/demo/scenarios'))
        return new Response(
          JSON.stringify({
            scenarios: [
              {
                key: 'scenario_a',
                title: 'Scenario A: Payment Service Repeated Failures',
                subtitle: 'Burst HTTP 500s',
                highlights: ['Triage & RAG'],
                simulated: true,
              },
            ],
          }),
          { status: 200 },
        );
      return new Response(JSON.stringify({}), { status: 200 });
    });

    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal(
      'WebSocket',
      class MockWebSocket {
        static OPEN = 1;
        readyState = 1;
        onopen: (() => void) | null = null;
        onmessage: ((e: MessageEvent) => void) | null = null;
        onclose: (() => void) | null = null;
        onerror: (() => void) | null = null;
        send() {}
        close() {}
      },
    );

    render(<App />);

    expect(screen.getByText(/Enterprise Autonomous AI Operations/i)).toBeInTheDocument();
    expect(screen.getByText(/RBAC Demo Credentials/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sign In to Operations Center/i }));

    await waitFor(() => {
      expect(screen.getByText(/Live Operations Command Center/i)).toBeInTheDocument();
    });

    // Verify all sidebar items exist including Explain My Operations
    const expectedNavs = [
      'Overview',
      'Live Incidents',
      'AI Investigation',
      'Explain My Operations',
      'Knowledge Intelligence',
      'Service Dependencies',
      'Resolution Center',
      'Agent Activity',
      'Incident Replay',
      'Audit Timeline',
      'Settings',
    ];
    for (const label of expectedNavs) {
      expect(screen.getByRole('button', { name: new RegExp(label, 'i') })).toBeInTheDocument();
    }

    // Verify dynamic KPI metric rendered from mock API
    expect(screen.getByText('42.5 ms')).toBeInTheDocument();
    expect(screen.getByText(/Scenario A: Payment Service Repeated Failures/i)).toBeInTheDocument();

    // Navigate to Explain My Operations and verify Business & Technical views
    fireEvent.click(screen.getByRole('button', { name: /Explain My Operations/i }));
    await waitFor(() => {
      expect(screen.getByText(/Plain-English Incident Briefing \(Business View\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Why Did the AI Decide This\?/i)).toBeInTheDocument();
    expect(screen.getAllByText(/payment-service-recovery-runbook\.md/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/SIMULATED ONLY \(NOT EXECUTED ON REAL INFRASTRUCTURE\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated Only \(Dry-Run Completed — Never Executed on Live Infrastructure\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Technical View/i }));
    await waitFor(() => {
      expect(screen.getByText(/Original Incident Logs/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/\[SIMULATED-EXEC\] DRY-RUN opsctl remediate/i)).toBeInTheDocument();
  });
});
