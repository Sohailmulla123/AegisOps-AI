import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  Code2,
  FileText,
  HelpCircle,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import type { IncidentExplanationResponse, LifecycleStageState, RemediationStepExplanation } from '../types/ops';
import { Card, EmptyState, SeverityBadge, SimulatedBadge, SkeletonRows, StatusBadge } from '../components/ui';
import type { NavKey } from '../layouts/AppShell';

type ExplainViewMode = 'business' | 'technical';

const LIFECYCLE_STYLES: Record<string, string> = {
  completed: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]',
  current: 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]',
  pending: 'bg-[#FAF5EE] text-[#806F63] border-[#DED0C0]',
  not_applicable: 'bg-[#EFE7DC]/70 text-[#806F63] border-[#DED0C0] border-dashed',
  failed: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]',
};

const STEP_EXEC_BADGE: Record<string, { label: string; cls: string }> = {
  proposed: { label: 'Proposed', cls: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]' },
  approved: { label: 'Approved', cls: 'bg-[#F9EDE3] text-[#B85D2A] border-[#E7C6AC]' },
  simulated: { label: 'Simulated (Not Executed)', cls: 'bg-[#EAE0D2] text-[#4A3028] border-[#C9B5A0]' },
  executed: { label: 'Executed', cls: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]' },
  rejected: { label: 'Rejected', cls: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]' },
  changes_requested: { label: 'Changes Requested', cls: 'bg-[#F8F1DF] text-[#946A22] border-[#E3D1A3]' },
};

const VERIFICATION_BADGE: Record<string, { label: string; cls: string }> = {
  passed: { label: 'Verified (Passed)', cls: 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]' },
  failed: { label: 'Failed Verification', cls: 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]' },
  pending: { label: 'Pending Verification', cls: 'bg-[#FAF5EE] text-[#806F63] border-[#DED0C0]' },
  not_run: { label: 'Not Run', cls: 'bg-[#EFE7DC] text-[#806F63] border-[#DED0C0]' },
};

function renderStageIcon(stage: LifecycleStageState) {
  if (stage.status === 'failed') return <XCircle className="w-4 h-4 text-[#9B3B36] shrink-0" />;
  if (stage.status === 'completed') return <CheckCircle2 className="w-4 h-4 text-[#3F6E4C] shrink-0" />;
  if (stage.status === 'current') return <Clock className="w-4 h-4 text-[#B85D2A] shrink-0" />;
  if (stage.stage_key === 'executed') return <ShieldAlert className="w-4 h-4 text-[#806F63] shrink-0" />;
  return <Clock className="w-4 h-4 text-[#A58D79] shrink-0" />;
}

export const ExplainOperationsPage: React.FC<{ onNavigate: (nav: NavKey) => void }> = ({ onNavigate }) => {
  const { token } = useAuth();
  const { incidents, selectedIncidentId, setSelectedIncidentId } = useOps();

  const activeId = selectedIncidentId || incidents[0]?.incident_id || null;
  const activeIncident = incidents.find((i) => i.incident_id === activeId);

  const [viewMode, setViewMode] = useState<ExplainViewMode>('business');
  const [explanation, setExplanation] = useState<IncidentExplanationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchExplanation = useCallback(async () => {
    if (!token || !activeId) {
      setExplanation(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await opsApi.getExplanation(token, activeId);
      setExplanation(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load operation explanation.');
      setExplanation(null);
    } finally {
      setLoading(false);
    }
  }, [token, activeId]);

  useEffect(() => {
    fetchExplanation();
  }, [
    fetchExplanation,
    activeIncident?.status,
    activeIncident?.investigation_count,
    activeIncident?.latest_report_id,
  ]);

  if (!activeId) {
    return (
      <EmptyState
        icon={<MessageSquareText className="w-6 h-6" />}
        title="No Incident Selected to Explain"
        description="Trigger a demo scenario or ingest an incident to view plain-English Business explanations alongside raw Technical telemetry."
        action={
          <button
            onClick={() => onNavigate('overview')}
            className="px-4 py-2 rounded-lg bg-[#4A3028] text-[#FFFDF9] text-xs font-semibold"
          >
            Go to Overview Command Center
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Incident Selector + Business/Technical Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">Explain My Operations</h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            Switch between plain-English Business explanations and raw Technical logs, commands, and API events — grounded in live incident data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select incident to explain"
            value={activeId}
            onChange={(e) => setSelectedIncidentId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] text-xs font-mono text-[#30231F]"
          >
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} ({inc.service} · {inc.severity})
              </option>
            ))}
          </select>

          <div
            role="tablist"
            aria-label="Explanation view mode"
            className="inline-flex rounded-lg border border-[#DED0C0] bg-[#EAE0D2] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'business'}
              onClick={() => setViewMode('business')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'business'
                  ? 'bg-[#4A3028] text-[#FFFDF9] shadow-sm'
                  : 'text-[#4A3028] hover:bg-[#FFFDF9]/60'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              Business View
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'technical'}
              onClick={() => setViewMode('technical')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'technical'
                  ? 'bg-[#4A3028] text-[#FFFDF9] shadow-sm'
                  : 'text-[#4A3028] hover:bg-[#FFFDF9]/60'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Technical View
            </button>
          </div>

          <button
            type="button"
            onClick={fetchExplanation}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] hover:bg-[#FAF5EE] text-xs font-semibold text-[#4A3028]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <Card className="p-4 bg-[#F7E8E6] border-[#E3BDB9] text-xs text-[#9B3B36]">{error}</Card>
      )}

      {loading && !explanation && <SkeletonRows count={5} />}

      {explanation && (
        <>
          {/* Incident Banner & Explicit Simulated vs Executed Distinction */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-sm font-bold text-[#2C1E1A]">
                  {explanation.incident_id}
                </span>
                <SeverityBadge severity={explanation.severity} />
                <StatusBadge status={explanation.incident_status} />
                <span className="px-2 py-0.5 rounded bg-[#EAE0D2] text-[#4A3028] text-xs font-mono">
                  {explanation.priority}
                </span>
                {explanation.simulated_incident && <SimulatedBadge />}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  onClick={() => onNavigate('investigation')}
                  className="font-semibold text-[#4A3028] hover:underline"
                >
                  Open AI Investigation &rarr;
                </button>
                <button
                  onClick={() => onNavigate('resolution')}
                  className="font-semibold text-[#765545] hover:underline"
                >
                  Approval Gate &rarr;
                </button>
              </div>
            </div>

            {/* 6-Stage Operational Lifecycle Distinction Strip */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63] mb-2">
                Action & Verification Lifecycle (Proposed · Approved · Simulated · Executed · Verified · Failed)
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
                {explanation.lifecycle_stages.map((st) => (
                  <div
                    key={st.stage_key}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      LIFECYCLE_STYLES[st.status] || LIFECYCLE_STYLES.pending
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold">{st.label}</span>
                      {renderStageIcon(st)}
                    </div>
                    <p className="text-[11px] leading-snug">{st.plain_english_detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {viewMode === 'business' ? (
            <BusinessViewContent explanation={explanation} />
          ) : (
            <TechnicalViewContent explanation={explanation} />
          )}
        </>
      )}
    </div>
  );
};

const BusinessViewContent: React.FC<{ explanation: IncidentExplanationResponse }> = ({ explanation }) => {
  const { business_view: bv, why_ai_decided: why, agent_investigations, remediation_steps, decision_timeline } =
    explanation;

  const qaItems: Array<{ question: string; answer: string; highlight?: 'warning' | 'success' | 'info' }> = [
    { question: 'What happened?', answer: bv.what_happened },
    { question: 'Which service is affected?', answer: bv.affected_service_summary },
    { question: 'Why is this incident important?', answer: bv.why_it_is_important },
    { question: 'What evidence was found?', answer: bv.evidence_found_summary },
    { question: 'What is the suspected root cause?', answer: bv.suspected_root_cause, highlight: 'info' },
    { question: 'Why was this particular solution selected?', answer: bv.why_solution_selected },
    { question: 'What will the solution change?', answer: bv.what_solution_changes },
    { question: 'What are the risks?', answer: bv.risks_summary, highlight: bv.risk_level === 'critical' || bv.risk_level === 'high' ? 'warning' : undefined },
    {
      question: 'Was the solution actually executed or only simulated?',
      answer: bv.execution_reality_explanation,
      highlight: bv.execution_reality === 'simulated_only' ? 'info' : undefined,
    },
    {
      question: 'Did verification pass or fail?',
      answer: bv.verification_explanation,
      highlight: bv.verification_status === 'passed' ? 'success' : bv.verification_status === 'failed' ? 'warning' : undefined,
    },
  ];

  const cardBg = (highlight?: 'warning' | 'success' | 'info') => {
    if (highlight === 'warning') return 'bg-[#F9EDE3]/70 border-[#E7C6AC]';
    if (highlight === 'success') return 'bg-[#E7F0E9]/70 border-[#BDD6C3]';
    if (highlight === 'info') return 'bg-[#FAF5EE] border-[#D5C3B0]';
    return 'bg-[#FFFDF9] border-[#DED0C0]';
  };

  return (
    <div className="space-y-6">
      {/* 1. Core Plain-English Q&A Cards */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#765545]" />
            Plain-English Incident Briefing (Business View)
          </h3>
          <span className="text-[11px] text-[#806F63]">
            Synthesized from live incident telemetry, agent reports, and verification probes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {qaItems.map((item) => (
            <div key={item.question} className={`p-3.5 rounded-xl border ${cardBg(item.highlight)}`}>
              <p className="text-xs font-bold text-[#4A3028]">{item.question}</p>
              <p className="mt-1.5 text-xs text-[#30231F] leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* 2. What Did Each AI Agent Investigate? */}
      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
          <Bot className="w-4 h-4 text-[#765545]" />
          What Did Each AI Agent Investigate? ({agent_investigations.length} Agent Stage{agent_investigations.length === 1 ? '' : 's'})
        </h3>

        {agent_investigations.length === 0 ? (
          <p className="text-xs text-[#806F63]">
            No AI agent stages have run for this incident yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {agent_investigations.map((ag, idx) => (
              <div
                key={`${ag.agent_name}-${ag.run_number}-${idx}`}
                className="p-3.5 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#2C1E1A]">{ag.friendly_name}</p>
                    <p className="text-[10px] font-mono text-[#806F63]">
                      {ag.agent_name} · Run #{ag.run_number}
                    </p>
                  </div>
                  <StatusBadge status={ag.status} />
                </div>
                <p className="text-[11px] text-[#765545]">
                  <strong>Investigated:</strong> {ag.what_it_investigated}
                </p>
                <p className="text-xs text-[#30231F] bg-[#FFFDF9] p-2.5 rounded-lg border border-[#EAE0D2]">
                  {ag.plain_english_finding}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 3. "Why did the AI decide this?" + Supporting Evidence & Source Citations */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#765545]" />
            Why Did the AI Decide This?
          </h3>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAE0D2] text-[#2C1E1A] border border-[#DED0C0]">
              {why.confidence_percent}% · {why.confidence_label}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] space-y-1.5">
          <p className="text-xs font-medium text-[#2C1E1A]">{why.decision_summary}</p>
          <p className="text-[11px] text-[#806F63]">{why.confidence_plain_english}</p>
        </div>

        {why.conflicting_signals_note && (
          <div className="p-3.5 rounded-xl bg-[#F9EDE3] border border-[#E7C6AC] flex items-start gap-2.5 text-xs text-[#9B3B36]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Conflicting Signals Influenced This Decision</p>
              <p className="mt-0.5 text-[#30231F]">{why.conflicting_signals_note}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#3F6E4C] uppercase tracking-wider">
              Supporting Observed Facts ({why.supporting_facts.length})
            </p>
            <ul className="space-y-1.5">
              {why.supporting_facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="p-2.5 rounded-lg bg-[#E7F0E9]/50 border border-[#BDD6C3] text-xs text-[#2C1E1A]"
                >
                  {fact}
                </li>
              ))}
            </ul>

            {why.alternatives_considered.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-bold text-[#765545] uppercase tracking-wider mb-1.5">
                  Alternative Causes Considered
                </p>
                <ul className="list-disc list-inside text-xs text-[#30231F] space-y-1">
                  {why.alternatives_considered.map((alt, idx) => (
                    <li key={idx}>{alt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#4A3028] uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Grounded Source Citations ({why.citations.length})
            </p>
            {why.citations.length === 0 ? (
              <div className="p-3 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs text-[#806F63]">
                {why.missing_knowledge_notice ||
                  'No matching runbook section was found in memory; decision relied on live telemetry signals and policy checks.'}
              </div>
            ) : (
              <div className="space-y-2">
                {why.citations.map((cit) => (
                  <div
                    key={cit.chunk_id}
                    className="p-3 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#2C1E1A] truncate">{cit.filename}</span>
                      <span className="px-2 py-0.5 rounded bg-[#EAE0D2] text-[#4A3028] text-[10px] font-semibold">
                        {cit.relevance_percent}% match
                      </span>
                    </div>
                    <p className="text-[11px] text-[#765545]">{cit.why_it_mattered}</p>
                    <p className="text-[11px] text-[#806F63] line-clamp-3">{cit.excerpt}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="p-2.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-[11px] text-[#4A3028] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#3F6E4C] shrink-0 mt-0.5" />
              <span>
                <strong>Policy Audit:</strong> {why.policy_audit_note}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* 4. Per-Step Remediation Explanation Table / Cards */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#765545]" />
            Remediation Steps Breakdown (Command, Plain English, Impact, Status, Verification & Rollback)
          </h3>
        </div>

        {remediation_steps.length === 0 ? (
          <p className="text-xs text-[#806F63]">No remediation steps proposed for this incident.</p>
        ) : (
          <div className="space-y-3">
            {remediation_steps.map((step) => (
              <RemediationStepCard key={step.step_number} step={step} />
            ))}
          </div>
        )}
      </Card>

      {/* 5. Incident Investigation Timeline (Complete Sequence of Agent Decisions) */}
      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[#765545]" />
          Incident Investigation & Decision Timeline ({decision_timeline.length} Events)
        </h3>

        {decision_timeline.length === 0 ? (
          <p className="text-xs text-[#806F63]">No timeline events recorded yet.</p>
        ) : (
          <ol className="space-y-2.5 border-l-2 border-[#DED0C0] ml-2 pl-4">
            {decision_timeline.map((item) => (
              <li
                key={`${item.sequence_number}-${item.stage}`}
                className="p-3 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#4A3028]">
                      Step #{item.sequence_number}
                    </span>
                    <span className="font-semibold text-[#2C1E1A]">{item.friendly_actor}</span>
                    <StatusBadge status={item.lifecycle_tag} />
                  </div>
                  <span className="text-[11px] text-[#806F63]">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-[#30231F]">{item.business_summary}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
};

const RemediationStepCard: React.FC<{ step: RemediationStepExplanation }> = ({ step }) => {
  const execMeta = STEP_EXEC_BADGE[step.execution_status] || STEP_EXEC_BADGE.proposed;
  const verMeta = VERIFICATION_BADGE[step.verification_result] || VERIFICATION_BADGE.pending;

  return (
    <div className="p-4 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-[#2C1E1A]">
          Step {step.step_number}: {step.action_title}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${execMeta.cls}`}>
            {execMeta.label}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${verMeta.cls}`}>
            {verMeta.label}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-[#FFFDF9] border border-[#EAE0D2] space-y-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#806F63]">
              Plain English Explanation
            </p>
            <p className="mt-0.5 text-[#30231F] leading-relaxed">{step.plain_english_explanation}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#806F63]">
              Original Command / Procedure
            </p>
            <code className="mt-0.5 block p-2 rounded bg-[#2C1E1A] text-[#F5EFE6] font-mono text-[11px] break-all">
              {step.original_command}
            </code>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#FFFDF9] border border-[#EAE0D2] space-y-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#806F63]">
              Expected Impact
            </p>
            <p className="mt-0.5 text-[#30231F]">{step.expected_impact}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#806F63]">
              Actual Execution Status & Verification Result
            </p>
            <p className="mt-0.5 text-[#4A3028] font-medium">{step.execution_status_label}</p>
            <p className="mt-0.5 text-[#806F63]">{step.verification_detail}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#806F63]">
              Rollback Strategy
            </p>
            <p className="mt-0.5 text-[#30231F]">{step.rollback_strategy}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const TechnicalViewContent: React.FC<{ explanation: IncidentExplanationResponse }> = ({ explanation }) => {
  const { technical_view: tv, remediation_steps, decision_timeline } = explanation;

  return (
    <div className="space-y-6">
      {/* Raw Logs & Simulated Execution Output */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#765545]" />
            Original Incident Logs ({tv.raw_logs.length})
          </h3>
          {tv.raw_logs.length === 0 ? (
            <p className="text-xs text-[#806F63]">No raw log lines attached to this incident.</p>
          ) : (
            <pre className="p-3.5 rounded-lg bg-[#2C1E1A] text-[#F5EFE6] font-mono text-[11px] overflow-x-auto max-h-64">
              {tv.raw_logs.join('\n')}
            </pre>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#2C1E1A] flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#765545]" />
            Simulated Execution Output ({tv.simulated_execution_logs.length})
          </h3>
          {tv.simulated_execution_logs.length === 0 ? (
            <p className="text-xs text-[#806F63]">
              No simulated execution logs recorded yet (plan awaits approval or was rejected).
            </p>
          ) : (
            <pre className="p-3.5 rounded-lg bg-[#2C1E1A] text-[#F5EFE6] font-mono text-[11px] overflow-x-auto max-h-64">
              {tv.simulated_execution_logs.join('\n')}
            </pre>
          )}
        </Card>
      </div>

      {/* Remediation Commands & Verification Probes */}
      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#2C1E1A]">
          Remediation Commands & Verification Probes
        </h3>
        {remediation_steps.length > 0 && (
          <div className="space-y-2">
            {remediation_steps.map((st) => (
              <div
                key={st.step_number}
                className="p-3 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] font-mono text-[11px] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#2C1E1A]">
                    Step {st.step_number}: {st.action_title}
                  </span>
                  <span className="text-[#765545]">
                    status={st.execution_status} | verify={st.verification_result} | simulated_only={String(st.simulated_only)}
                  </span>
                </div>
                <div className="text-[#4A3028]">$ {st.original_command}</div>
              </div>
            ))}
          </div>
        )}

        {tv.confidence_formula && (
          <div className="p-3 rounded-lg bg-[#EAE0D2]/60 border border-[#DED0C0] font-mono text-[11px] text-[#2C1E1A]">
            <strong>Confidence Formula:</strong> {tv.confidence_formula}
          </div>
        )}

        {tv.verification_checks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {tv.verification_checks.map((chk, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border text-xs ${
                  chk.passed ? 'bg-[#E7F0E9]/60 border-[#BDD6C3]' : 'bg-[#F7E8E6]/60 border-[#E3BDB9]'
                }`}
              >
                <p className="font-bold text-[#2C1E1A]">{chk.check_name}</p>
                <p className="text-[11px] font-mono text-[#806F63] mt-1">Expected: {chk.expected_outcome}</p>
                <p className="text-[11px] font-mono text-[#30231F] mt-0.5">Observed: {chk.observed_outcome}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Raw ADK Agent Traces */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#2C1E1A]">
          Raw ADK Agent Outputs & Traces ({tv.agent_traces.length})
        </h3>
        <div className="space-y-2.5">
          {tv.agent_traces.map((tr) => (
            <div
              key={tr.trace_id}
              className="p-3 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#2C1E1A]">
                  {tr.agent_name} (Run #{tr.run_number}) · {tr.trace_id}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#806F63]">{tr.duration_ms} ms</span>
                  <StatusBadge status={tr.status} />
                </div>
              </div>
              <p className="font-mono text-[11px] text-[#765545]">
                Tools: {tr.tool_calls.length ? tr.tool_calls.join(', ') : 'none'}
              </p>
              <pre className="p-2 rounded bg-[#FFFDF9] border border-[#EAE0D2] font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                {tr.error ? `ERROR: ${tr.error}` : tr.output_summary || tr.input_summary}
              </pre>
            </div>
          ))}
        </div>
      </Card>

      {/* Raw API / Replay & Audit Events */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#2C1E1A]">
          Raw API, Replay & Audit Events ({decision_timeline.length} Replay · {tv.audit_events.length} Audit)
        </h3>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {decision_timeline.map((ev) => (
            <div
              key={`${ev.sequence_number}-${ev.stage}`}
              className="p-2.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] font-mono text-[11px]"
            >
              <div className="flex justify-between text-[#4A3028] font-semibold">
                <span>
                  #{ev.sequence_number} {ev.technical_summary}
                </span>
                <span>{new Date(ev.timestamp).toISOString()}</span>
              </div>
              {Object.keys(ev.raw_payload).length > 0 && (
                <pre className="mt-1 text-[10px] text-[#806F63] overflow-x-auto">
                  {JSON.stringify(ev.raw_payload)}
                </pre>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
