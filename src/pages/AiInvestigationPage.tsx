import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Scale,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import { Card, EmptyState, SeverityBadge, SimulatedBadge, StatusBadge } from '../components/ui';
import type { NavKey } from '../layouts/AppShell';

export const AiInvestigationPage: React.FC<{ onNavigate: (nav: NavKey) => void }> = ({ onNavigate }) => {
  const { token, hasPermission } = useAuth();
  const {
    incidents,
    reportsByIncident,
    traces,
    selectedIncidentId,
    setSelectedIncidentId,
    pushToast,
    refreshAll,
  } = useOps();
  const [rerunning, setRerunning] = useState(false);

  const selectedIncident = incidents.find((i) => i.incident_id === selectedIncidentId) || incidents[0];
  const reports = selectedIncident ? reportsByIncident[selectedIncident.incident_id] || [] : [];
  const latestReport = reports[reports.length - 1];
  const incidentTraces = selectedIncident
    ? traces.filter((t) => t.incident_id === selectedIncident.incident_id)
    : [];

  const handleRerun = async () => {
    if (!token || !selectedIncident) return;
    setRerunning(true);
    try {
      await opsApi.reinvestigate(token, selectedIncident.incident_id);
      await refreshAll();
      pushToast({
        kind: 'success',
        title: 'Re-Investigation Complete',
        message: `Completed fresh 7-agent ADK run for ${selectedIncident.incident_id}.`,
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Re-Investigation Failed',
        message: err instanceof Error ? err.message : 'Unable to run investigation.',
      });
    } finally {
      setRerunning(false);
    }
  };

  if (!selectedIncident) {
    return (
      <EmptyState
        icon={<Cpu className="w-6 h-6" />}
        title="No Incident Selected"
        description="Ingest an incident or run a demo scenario to inspect multi-agent Google ADK investigation and Root Cause Analysis."
        action={
          <button
            onClick={() => onNavigate('overview')}
            className="px-4 py-2 rounded-lg bg-[#4A3028] text-[#FFFDF9] text-xs font-semibold"
          >
            Go to Command Center
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">
            Multi-Agent AI Investigation & Root Cause Analysis
          </h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            Google ADK Sequential Pipeline: Triage &rarr; RAG &rarr; Diagnostics &rarr; Resolution &rarr; Validation &rarr; Ticket &rarr; Supervisor
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={selectedIncident.incident_id}
            onChange={(e) => setSelectedIncidentId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] text-xs font-mono text-[#30231F]"
          >
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} ({inc.service} · {inc.severity})
              </option>
            ))}
          </select>
          {hasPermission('investigations:run') && (
            <button
              onClick={handleRerun}
              disabled={rerunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rerunning ? 'animate-spin' : ''}`} />
              {rerunning ? 'Running ADK...' : 'Re-Run Investigation'}
            </button>
          )}
          <button
            onClick={() => onNavigate('explain')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] hover:bg-[#FAF5EE] text-[#4A3028] text-xs font-semibold"
          >
            Explain in Plain English
          </button>
        </div>
      </div>

      {/* Incident Header Card */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-sm font-bold text-[#2C1E1A]">
              {selectedIncident.incident_id}
            </span>
            <SeverityBadge severity={selectedIncident.severity} />
            <StatusBadge status={selectedIncident.status} />
            <span className="px-2 py-0.5 rounded bg-[#EAE0D2] text-[#4A3028] text-xs font-mono">
              {selectedIncident.priority}
            </span>
            {selectedIncident.simulated && <SimulatedBadge />}
          </div>
          <span className="text-xs text-[#806F63]">
            Investigation Runs: <strong>{selectedIncident.investigation_count}</strong> &middot; Ticket:{' '}
            <strong className="font-mono">{selectedIncident.ticket_id || 'Pending'}</strong>
          </span>
        </div>
        <p className="mt-2.5 text-sm text-[#30231F]">{selectedIncident.description}</p>
        {latestReport && (
          <div className="mt-3 p-3.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs text-[#4A3028]">
            <strong>Supervisor Executive Summary:</strong> {latestReport.executive_summary}
          </div>
        )}
      </Card>

      {/* Conflicting Evidence Alert Panel (Module 7) */}
      {latestReport && latestReport.diagnosis.conflicting_evidence.length > 0 && (
        <Card className="p-5 border-[#B85D2A] bg-[#F9EDE3]/60">
          <div className="flex items-center gap-2 text-[#9B3B36] mb-3">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="text-sm font-bold">
              Conflicting Evidence Detected ({latestReport.diagnosis.conflicting_evidence.length})
            </h3>
          </div>
          <div className="space-y-3">
            {latestReport.diagnosis.conflicting_evidence.map((cnf) => (
              <div
                key={cnf.conflict_id}
                className="p-4 rounded-lg bg-[#FFFDF9] border border-[#E7C6AC] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2C1E1A]">{cnf.topic}</span>
                  <span className="text-[11px] font-semibold text-[#9B3B36]">
                    Confidence Penalty: -{Math.round(cnf.impact_on_confidence * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded bg-[#FAF5EE] border border-[#DED0C0]">
                    <p className="font-semibold text-[#4A3028]">{cnf.source_a}</p>
                    <p className="text-[#30231F] mt-1 font-mono text-[11px]">{cnf.claim_a}</p>
                  </div>
                  <div className="p-2.5 rounded bg-[#FAF5EE] border border-[#DED0C0]">
                    <p className="font-semibold text-[#4A3028]">{cnf.source_b}</p>
                    <p className="text-[#30231F] mt-1 font-mono text-[11px]">{cnf.claim_b}</p>
                  </div>
                </div>
                <p className="text-xs text-[#765545]">
                  <strong>Recommended Clarification:</strong> {cnf.recommended_clarification}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 7-Stage ADK Agent Workflow Visualization (Module 4) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-[#2C1E1A] mb-3 flex items-center gap-2">
          <Bot className="w-4 h-4 text-[#765545]" />
          ADK Multi-Agent Stage Execution
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {(latestReport?.agent_traces.length ? latestReport.agent_traces : incidentTraces).map((tr) => (
            <div
              key={tr.trace_id}
              className="p-3.5 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#2C1E1A] truncate">{tr.agent_name}</span>
                <StatusBadge status={tr.status} />
              </div>
              <p className="text-[11px] text-[#806F63]">{tr.current_task}</p>
              <div className="text-[11px] text-[#30231F] bg-[#FFFDF9] p-2 rounded border border-[#EAE0D2] max-h-20 overflow-y-auto font-mono">
                {tr.error ? `ERROR: ${tr.error}` : tr.output_summary || tr.input_summary}
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#806F63]">
                <span>Tools: {tr.tool_calls.length ? tr.tool_calls.join(', ') : 'none'}</span>
                <span className="font-mono">{tr.duration_ms} ms</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Root Cause Report (Module 5) */}
      {latestReport && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#2C1E1A]">
                Structured Root Cause Analysis
              </h3>
              <button
                onClick={() => onNavigate('resolution')}
                className="text-xs font-semibold text-[#4A3028] hover:underline"
              >
                Review Proposed Remediation &rarr;
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-[#EAE0D2]/60 border border-[#DED0C0]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63]">
                Primary Root Cause Assessment
              </p>
              <p className="text-sm font-semibold text-[#2C1E1A] mt-1">
                {latestReport.diagnosis.possible_root_cause}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold text-[#3F6E4C] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Confirmed Facts (Observed)
                </h4>
                <ul className="space-y-2">
                  {latestReport.diagnosis.confirmed_facts.map((fact, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#E7F0E9]/50 border border-[#BDD6C3] text-xs text-[#2C1E1A]"
                    >
                      <p className="font-mono text-[11px] break-words">{fact.statement}</p>
                      <p className="text-[10px] text-[#3F6E4C] mt-1">Source: {fact.source}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold text-[#765545] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Hypotheses (Inferred)
                </h4>
                <ul className="space-y-2">
                  {latestReport.diagnosis.ai_hypotheses.map((hyp, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs text-[#30231F]"
                    >
                      <p>{hyp.statement}</p>
                      <p className="text-[10px] text-[#806F63] mt-1">Source: {hyp.source}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#806F63] uppercase tracking-wider mb-2">
                Alternative Explanations
              </h4>
              <ul className="list-disc list-inside text-xs text-[#30231F] space-y-1">
                {latestReport.diagnosis.alternative_explanations.map((alt, idx) => (
                  <li key={idx}>{alt}</li>
                ))}
              </ul>
            </div>
          </Card>

          <div className="space-y-6">
            {/* Explicit Confidence Breakdown */}
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#765545]" />
                Confidence Calculation
              </h3>
              <div className="text-3xl font-bold text-[#4A3028] tabular-nums">
                {Math.round(latestReport.final_confidence * 100)}%
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#806F63]">RAG Grounding</span>
                  <span className="font-mono font-semibold">
                    {latestReport.diagnosis.confidence_breakdown.knowledge_grounding_score}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#806F63]">Log Corroboration</span>
                  <span className="font-mono font-semibold">
                    {latestReport.diagnosis.confidence_breakdown.log_corroboration_score}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#806F63]">Validation Factor</span>
                  <span className="font-mono font-semibold">
                    {latestReport.diagnosis.confidence_breakdown.validation_factor}
                  </span>
                </div>
                <div className="flex justify-between text-[#9B3B36]">
                  <span>Conflict Penalty</span>
                  <span className="font-mono font-semibold">
                    -{latestReport.diagnosis.confidence_breakdown.conflict_penalty}
                  </span>
                </div>
              </div>
              <p className="text-[11px] font-mono bg-[#FAF5EE] p-2.5 rounded border border-[#DED0C0] text-[#4A3028]">
                {latestReport.diagnosis.confidence_breakdown.formula_explanation}
              </p>
            </Card>

            {/* Grounded RAG Citations */}
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#765545]" />
                Knowledge Citations ({latestReport.knowledge.retrieved_sources.length})
              </h3>
              {latestReport.knowledge.retrieved_sources.length === 0 ? (
                <p className="text-xs text-[#806F63]">
                  {latestReport.knowledge.missing_information[0] ||
                    'No matching knowledge chunks retrieved.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {latestReport.knowledge.retrieved_sources.map((src) => (
                    <div
                      key={src.chunk_id}
                      className="p-2.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#4A3028] truncate">
                          {src.filename}
                        </span>
                        <span className="font-mono text-[11px] text-[#765545]">
                          sim={src.relevance_score.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#806F63] mt-1 line-clamp-3">{src.excerpt}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
