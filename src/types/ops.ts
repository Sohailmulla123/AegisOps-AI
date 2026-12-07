export type UserRole = 'Administrator' | 'Operator' | 'Viewer';

export interface UserInfo {
  username: string;
  full_name: string;
  role: UserRole;
  permissions: string[];
}

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type IncidentStatus =
  | 'open'
  | 'investigating'
  | 'awaiting_approval'
  | 'remediating'
  | 'resolved'
  | 'reopened'
  | 'duplicate';

export interface DuplicateMatch {
  matched_incident_id: string;
  similarity_score: number;
  reason: string;
}

export interface IncidentRecord {
  incident_id: string;
  service: string;
  severity: SeverityLevel;
  original_severity?: SeverityLevel | null;
  priority: string;
  category: string;
  description: string;
  timestamp: string;
  ingested_at: string;
  logs: string[];
  metadata: Record<string, unknown>;
  fingerprint: string;
  status: IncidentStatus;
  simulated: boolean;
  scenario_key?: string | null;
  duplicate_of?: string | null;
  duplicate_match?: DuplicateMatch | null;
  affected_services: string[];
  ticket_id?: string | null;
  investigation_count: number;
  last_investigation_duration_ms?: number | null;
  latest_report_id?: string | null;
}

export interface TicketRecord {
  ticket_id: string;
  incident_id: string;
  title: string;
  owner_team: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  investigation_summary: string;
  notes: string[];
}

export interface AgentExecutionTrace {
  trace_id: string;
  incident_id: string;
  run_number: number;
  agent_name: string;
  role_summary: string;
  current_task: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'retrying';
  input_summary: string;
  output_summary: string;
  duration_ms: number;
  error?: string | null;
  tool_calls: string[];
  started_at: string;
  completed_at?: string | null;
}

export interface ConflictingEvidenceItem {
  conflict_id: string;
  topic: string;
  source_a: string;
  claim_a: string;
  source_b: string;
  claim_b: string;
  severity: string;
  impact_on_confidence: number;
  recommended_clarification: string;
}

export interface EvidenceItem {
  statement: string;
  kind: 'confirmed_fact' | 'ai_hypothesis';
  source: string;
}

export interface ConfidenceBreakdown {
  knowledge_grounding_score: number;
  log_corroboration_score: number;
  conflict_penalty: number;
  validation_factor: number;
  final_confidence: number;
  formula_explanation: string;
}

export interface RemediationStep {
  step_number: number;
  action_title: string;
  command_or_procedure: string;
  is_destructive: boolean;
  simulated_only: boolean;
  expected_effect: string;
}

export interface ResolutionOutput {
  plan_title: string;
  steps: RemediationStep[];
  risk_level: string;
  estimated_impact: string;
  required_permissions: string[];
  dependencies: string[];
  side_effects: string[];
  failure_scenarios: string[];
  rollback_procedure: string[];
  validation_checklist: string[];
  expected_outcome: string;
  requires_human_approval: boolean;
}

export interface BlastRadiusReport {
  root_service: string;
  impacted_count: number;
  affected_components: Array<{
    service_id: string;
    label: string;
    impact_direction: string;
    hop_distance: number;
    dependency_path: string[];
    impact_reason: string;
    severity_projection: string;
  }>;
  dependency_paths: string[][];
  narrative_summary: string;
  evidence_basis: string[];
}

export interface InvestigationReport {
  report_id: string;
  incident_id: string;
  run_number: number;
  created_at: string;
  ai_execution_mode: string;
  adk_framework: string;
  executive_summary: string;
  triage: {
    category: string;
    normalized_severity: SeverityLevel;
    priority: string;
    affected_services: string[];
    is_duplicate: boolean;
    duplicate_of?: string | null;
    triage_rationale: string;
  };
  knowledge: {
    queries_executed: string[];
    retrieved_sources: Array<{
      document_id: string;
      filename: string;
      chunk_id: string;
      relevance_score: number;
      excerpt: string;
    }>;
    verified_guidance: string[];
    missing_information: string[];
    has_sufficient_knowledge: boolean;
  };
  diagnosis: {
    incident_summary: string;
    possible_root_cause: string;
    confirmed_facts: EvidenceItem[];
    ai_hypotheses: EvidenceItem[];
    related_log_events: string[];
    correlated_incident_ids: string[];
    conflicting_evidence: ConflictingEvidenceItem[];
    alternative_explanations: string[];
    recommended_investigation_steps: string[];
    confidence_breakdown: ConfidenceBreakdown;
  };
  resolution: ResolutionOutput;
  validation: {
    is_validated: boolean;
    confidence_adjustment: number;
    unsupported_claims: string[];
    conflict_flags: string[];
    needs_reinvestigation: boolean;
    policy_checks_passed: string[];
    rationale: string;
  };
  ticket_update: {
    ticket_id: string;
    owner_team: string;
    assigned_priority: string;
    new_status: string;
    summary_recorded: string;
  };
  blast_radius: BlastRadiusReport;
  final_confidence: number;
  requires_human_approval: boolean;
  agent_traces: AgentExecutionTrace[];
}

export interface DocumentRecord {
  document_id: string;
  filename: string;
  file_type: string;
  size_bytes: number;
  service_tag?: string | null;
  category: string;
  status: 'processing' | 'indexed' | 'failed';
  chunk_count: number;
  ocr_used: boolean;
  embedding_backend: string;
  uploaded_at: string;
  uploaded_by: string;
  error_message?: string | null;
  preview_text: string;
}

export interface RetrievalHit {
  chunk_id: string;
  document_id: string;
  filename: string;
  chunk_index: number;
  score: number;
  content: string;
  citation: string;
  metadata: Record<string, string>;
}

export interface RetrievalResponse {
  query: string;
  hits: RetrievalHit[];
  grounded_context: string;
  has_verified_knowledge: boolean;
  missing_knowledge_notice?: string | null;
  embedding_backend: string;
}

export interface ServiceNode {
  id: string;
  label: string;
  tier: string;
  owner_team: string;
  criticality: string;
  health_status: string;
}

export interface ServiceEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  latency_impact: string;
}

export interface ServiceTopology {
  nodes: ServiceNode[];
  edges: ServiceEdge[];
}

export interface ApprovalRecord {
  approval_id: string;
  incident_id: string;
  report_id: string;
  ticket_id?: string | null;
  plan_title: string;
  risk_level: string;
  status: 'pending' | 'approved' | 'rejected' | 'changes_requested' | 'executed';
  requested_at: string;
  decided_at?: string | null;
  decided_by?: string | null;
  decider_role?: string | null;
  comments: Array<{
    author: string;
    role: string;
    decision: string;
    comment: string;
    timestamp: string;
  }>;
  simulated_execution_log: string[];
  verification_report_id?: string | null;
}

export interface SelfEvaluationReport {
  evaluation_id: string;
  incident_id: string;
  approval_id: string;
  evaluated_at: string;
  overall_passed: boolean;
  checks: Array<{
    check_name: string;
    expected_outcome: string;
    observed_outcome: string;
    passed: boolean;
  }>;
  decision: string;
  summary: string;
}

export interface AuditEvent {
  event_id: string;
  timestamp: string;
  event_type: string;
  actor: string;
  actor_role: string;
  incident_id?: string | null;
  summary: string;
  details: Record<string, unknown>;
}

export interface IncidentReplayResponse {
  incident_id: string;
  total_events: number;
  events: Array<{
    replay_event_id: string;
    incident_id: string;
    sequence_number: number;
    timestamp: string;
    stage: string;
    agent_or_actor: string;
    status: string;
    summary: string;
    payload: Record<string, unknown>;
  }>;
  initial_diagnosis_summary?: string | null;
  final_diagnosis_summary?: string | null;
  initial_confidence?: number | null;
  final_confidence?: number | null;
  failed_steps: string[];
}

export interface MemoryStats {
  storage_mode: string;
  persistence_warning: string;
  incidents_count: number;
  tickets_count: number;
  documents_count: number;
  vector_chunks_count: number;
  audit_events_count: number;
  replay_events_count: number;
  active_ws_clients: number;
  estimated_memory_mb: number;
  retention_limits: Record<string, number>;
}

export interface DashboardMetrics {
  total_incidents: number;
  critical_incidents: number;
  active_investigations: number;
  resolved_incidents: number;
  pending_approvals: number;
  reopened_incidents: number;
  duplicate_incidents: number;
  average_investigation_duration_ms: number;
  severity_distribution: Record<string, number>;
  status_distribution: Record<string, number>;
  service_health: Array<{
    service_id: string;
    label: string;
    tier: string;
    health: string;
    active_incidents: number;
    owner_team: string;
  }>;
  active_agent_executions: Array<{
    trace_id: string;
    incident_id: string;
    agent_name: string;
    status: string;
    current_task: string;
    duration_ms: number;
    is_running: boolean;
  }>;
  memory_stats: MemoryStats;
  ai_execution_mode: string;
}

export interface DemoScenario {
  key: string;
  title: string;
  subtitle: string;
  highlights: string[];
  simulated: boolean;
}

export interface LifecycleStageState {
  stage_key: 'proposed' | 'approved' | 'simulated' | 'executed' | 'verified' | 'failed' | string;
  label: string;
  status: 'completed' | 'current' | 'pending' | 'not_applicable' | 'failed' | string;
  plain_english_detail: string;
  actor?: string | null;
  timestamp?: string | null;
}

export interface AgentExplanation {
  agent_name: string;
  friendly_name: string;
  run_number: number;
  status: string;
  what_it_investigated: string;
  plain_english_finding: string;
  duration_ms: number;
  tools_used: string[];
  raw_output_summary: string;
  error?: string | null;
}

export interface RemediationStepExplanation {
  step_number: number;
  action_title: string;
  original_command: string;
  plain_english_explanation: string;
  expected_impact: string;
  is_destructive: boolean;
  simulated_only: boolean;
  execution_status: 'proposed' | 'approved' | 'simulated' | 'executed' | 'rejected' | 'changes_requested' | string;
  execution_status_label: string;
  verification_result: 'passed' | 'failed' | 'pending' | 'not_run' | string;
  verification_detail: string;
  rollback_strategy: string;
}

export interface DecisionCitation {
  document_id: string;
  filename: string;
  chunk_id: string;
  relevance_score: number;
  relevance_percent: number;
  excerpt: string;
  why_it_mattered: string;
}

export interface WhyAiDecidedThis {
  decision_summary: string;
  confidence_percent: number;
  confidence_label: string;
  confidence_plain_english: string;
  supporting_facts: string[];
  ai_inferences: string[];
  alternatives_considered: string[];
  conflicting_signals_note?: string | null;
  policy_audit_note: string;
  citations: DecisionCitation[];
  missing_knowledge_notice?: string | null;
}

export interface TimelineDecisionItem {
  sequence_number: number;
  timestamp: string;
  actor: string;
  friendly_actor: string;
  stage: string;
  lifecycle_tag: string;
  business_summary: string;
  technical_summary: string;
  raw_payload: Record<string, unknown>;
}

export interface BusinessSummary {
  what_happened: string;
  affected_service_summary: string;
  affected_services: string[];
  why_it_is_important: string;
  evidence_found_summary: string;
  suspected_root_cause: string;
  why_solution_selected: string;
  what_solution_changes: string;
  risks_summary: string;
  risk_level: string;
  execution_reality: string;
  execution_reality_explanation: string;
  verification_status: 'passed' | 'failed' | 'pending' | string;
  verification_explanation: string;
}

export interface TechnicalDetails {
  raw_logs: string[];
  simulated_execution_logs: string[];
  agent_traces: AgentExecutionTrace[];
  api_and_replay_events: Array<{
    replay_event_id: string;
    incident_id: string;
    sequence_number: number;
    timestamp: string;
    stage: string;
    agent_or_actor: string;
    status: string;
    summary: string;
    payload: Record<string, unknown>;
  }>;
  audit_events: AuditEvent[];
  confidence_formula?: string | null;
  verification_checks: Array<{
    check_name: string;
    expected_outcome: string;
    observed_outcome: string;
    passed: boolean;
  }>;
  raw_incident_metadata: Record<string, unknown>;
}

export interface IncidentExplanationResponse {
  incident_id: string;
  service: string;
  severity: string;
  priority: string;
  incident_status: string;
  simulated_incident: boolean;
  investigation_runs: number;
  latest_report_id?: string | null;
  business_view: BusinessSummary;
  lifecycle_stages: LifecycleStageState[];
  agent_investigations: AgentExplanation[];
  why_ai_decided: WhyAiDecidedThis;
  remediation_steps: RemediationStepExplanation[];
  decision_timeline: TimelineDecisionItem[];
  technical_view: TechnicalDetails;
}
