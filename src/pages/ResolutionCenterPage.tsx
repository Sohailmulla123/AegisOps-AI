import React, { useState } from 'react';
import { CheckCircle2, CheckSquare, ShieldAlert, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import { Card, EmptyState, SeverityBadge, StatusBadge } from '../components/ui';
import type { NavKey } from '../layouts/AppShell';

export const ResolutionCenterPage: React.FC<{ onNavigate?: (nav: NavKey) => void }> = ({ onNavigate }) => {
  const { token, hasPermission } = useAuth();
  const { approvals, reportsByIncident, evaluationsByIncident, tickets, setSelectedIncidentId, pushToast, refreshAll } = useOps();
  const canApprove = hasPermission('approvals:decide');

  const [commentByApproval, setCommentByApproval] = useState<Record<string, string>>({});
  const [failCheckByApproval, setFailCheckByApproval] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDecision = async (
    approvalId: string,
    decision: 'approve' | 'reject' | 'request_changes',
  ) => {
    if (!token || !canApprove) return;
    setBusyId(approvalId);
    try {
      const res = await opsApi.decideApproval(
        token,
        approvalId,
        decision,
        commentByApproval[approvalId] || '',
        Boolean(failCheckByApproval[approvalId]),
      );
      await refreshAll();
      if (res.reopened) {
        pushToast({
          kind: 'warning',
          title: 'Verification Failed — Incident Reopened',
          message: 'Self-Evaluation detected failed probes and restarted multi-agent investigation.',
        });
      } else {
        pushToast({
          kind: 'success',
          title: `Decision Recorded: ${decision}`,
          message: `Approval ${approvalId} updated cleanly.`,
        });
      }
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Action Blocked',
        message: err instanceof Error ? err.message : 'Decision failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#2C1E1A]">
          Resolution Center, Risk Simulator & Human Approvals
        </h2>
        <p className="text-xs text-[#806F63] mt-0.5">
          Every proposed remediation undergoes risk simulation, RBAC approval, simulated execution, and closed-loop verification.
        </p>
      </div>

      {approvals.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6" />}
          title="No Pending or Historical Approvals"
          description="When AI agents propose a remediation plan, its risk evaluation and approval gate appear here."
        />
      ) : (
        <div className="space-y-4">
          {approvals.map((apr) => {
            const reports = reportsByIncident[apr.incident_id] || [];
            const rep = reports.find((r) => r.report_id === apr.report_id) || reports[reports.length - 1];
            const evals = (evaluationsByIncident[apr.incident_id] || []).filter(
              (ev) => ev.approval_id === apr.approval_id,
            );
            const isPending = apr.status === 'pending' || apr.status === 'changes_requested';

            return (
              <Card key={apr.approval_id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#4A3028]">{apr.approval_id}</span>
                    <span className="font-mono text-xs text-[#806F63]">{apr.incident_id}</span>
                    <SeverityBadge severity={apr.risk_level} />
                    <StatusBadge status={apr.status} />
                  </div>
                  <span className="text-xs text-[#806F63]">
                    Requested {new Date(apr.requested_at).toLocaleTimeString()}
                    {apr.decided_by && ` · Decided by ${apr.decided_by} (${apr.decider_role})`}
                    {onNavigate && (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIncidentId(apr.incident_id);
                            onNavigate('explain');
                          }}
                          className="font-semibold text-[#4A3028] hover:underline"
                        >
                          Explain My Operations &rarr;
                        </button>
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#2C1E1A]">{apr.plan_title}</h3>
                  {rep && (
                    <p className="text-xs text-[#806F63] mt-1">{rep.resolution.estimated_impact}</p>
                  )}
                </div>

                {rep && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] space-y-2">
                      <p className="font-semibold text-[#4A3028]">Simulated Remediation Steps</p>
                      {rep.resolution.steps.map((st) => (
                        <div key={st.step_number} className="border-l-2 border-[#765545] pl-2.5">
                          <p className="font-semibold text-[#2C1E1A]">
                            {st.step_number}. {st.action_title}
                          </p>
                          <code className="text-[11px] font-mono text-[#765545] block">
                            {st.command_or_procedure}
                          </code>
                        </div>
                      ))}
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] space-y-2">
                      <p className="font-semibold text-[#4A3028]">Rollback Strategy & Checklist</p>
                      <ul className="list-disc list-inside text-[#30231F] space-y-1">
                        {rep.resolution.rollback_procedure.map((rb, idx) => (
                          <li key={idx}>{rb}</li>
                        ))}
                      </ul>
                      <p className="font-semibold text-[#4A3028] pt-1">Failure Scenarios</p>
                      <ul className="list-disc list-inside text-[#806F63] space-y-1">
                        {rep.resolution.failure_scenarios.map((fs, idx) => (
                          <li key={idx}>{fs}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Human Approval Controls */}
                {isPending && (
                  <div className="pt-3 border-t border-[#DED0C0] space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        placeholder="Add operator approval/rejection comment..."
                        value={commentByApproval[apr.approval_id] || ''}
                        onChange={(e) =>
                          setCommentByApproval((prev) => ({
                            ...prev,
                            [apr.approval_id]: e.target.value,
                          }))
                        }
                        className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#765545] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(failCheckByApproval[apr.approval_id])}
                          onChange={(e) =>
                            setFailCheckByApproval((prev) => ({
                              ...prev,
                              [apr.approval_id]: e.target.checked,
                            }))
                          }
                        />
                        Simulate verification failure (test reopen loop)
                      </label>
                    </div>
                    {canApprove ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleDecision(apr.approval_id, 'approve')}
                          disabled={busyId === apr.approval_id}
                          className="px-3.5 py-2 rounded-lg bg-[#3F6E4C] hover:bg-[#31573B] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
                        >
                          Approve & Run Simulated Fix
                        </button>
                        <button
                          onClick={() => handleDecision(apr.approval_id, 'request_changes')}
                          disabled={busyId === apr.approval_id}
                          className="px-3.5 py-2 rounded-lg bg-[#EAE0D2] hover:bg-[#DED0C0] text-[#4A3028] text-xs font-semibold"
                        >
                          Request Changes
                        </button>
                        <button
                          onClick={() => handleDecision(apr.approval_id, 'reject')}
                          disabled={busyId === apr.approval_id}
                          className="px-3.5 py-2 rounded-lg bg-[#F7E8E6] hover:bg-[#EBD2CF] text-[#9B3B36] border border-[#E3BDB9] text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-[#9B3B36] flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        RBAC Enforcement: Viewer role cannot approve or execute remediations.
                      </p>
                    )}
                  </div>
                )}

                {/* Simulated Execution Log + Self Evaluation Verification */}
                {apr.simulated_execution_log.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#2C1E1A] text-[#F5EFE6] font-mono text-[11px] space-y-1">
                    {apr.simulated_execution_log.map((ln, idx) => (
                      <div key={idx}>{ln}</div>
                    ))}
                  </div>
                )}

                {evals.map((ev) => (
                  <div
                    key={ev.evaluation_id}
                    className={`p-3.5 rounded-lg border text-xs ${
                      ev.overall_passed
                        ? 'bg-[#E7F0E9]/60 border-[#BDD6C3]'
                        : 'bg-[#F7E8E6]/70 border-[#E3BDB9]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold mb-2">
                      <span className="flex items-center gap-1.5">
                        {ev.overall_passed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#3F6E4C]" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#9B3B36]" />
                        )}
                        Self-Evaluation Verification ({ev.evaluation_id})
                      </span>
                      <span>{ev.decision.replace(/_/g, ' ')}</span>
                    </div>
                    <p className="mb-2">{ev.summary}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {ev.checks.map((chk, idx) => (
                        <div key={idx} className="p-2 rounded bg-[#FFFDF9] border border-[#DED0C0]">
                          <p className="font-semibold text-[#2C1E1A]">{chk.check_name}</p>
                          <p className="text-[11px] text-[#806F63]">Expected: {chk.expected_outcome}</p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              chk.passed ? 'text-[#3F6E4C]' : 'text-[#9B3B36]'
                            }`}
                          >
                            Observed: {chk.observed_outcome}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </Card>
            );
          })}
        </div>
      )}

      {/* In-Memory Ticket Registry */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-[#2C1E1A] mb-3">
          In-Memory Incident Tickets ({tickets.length})
        </h3>
        {tickets.length === 0 ? (
          <p className="text-xs text-[#806F63]">No tickets created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DED0C0] text-[11px] uppercase text-[#806F63]">
                  <th className="py-2 px-3">Ticket ID</th>
                  <th className="py-2 px-3">Incident</th>
                  <th className="py-2 px-3">Owner Team</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Title</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0D2]">
                {tickets.map((t) => (
                  <tr key={t.ticket_id}>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#4A3028]">{t.ticket_id}</td>
                    <td className="py-2.5 px-3 font-mono">{t.incident_id}</td>
                    <td className="py-2.5 px-3">{t.owner_team}</td>
                    <td className="py-2.5 px-3 font-mono">{t.priority}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-2.5 px-3 max-w-md truncate">{t.title}</td>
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
