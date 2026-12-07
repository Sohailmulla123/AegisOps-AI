import React, { useState } from 'react';
import { Bot } from 'lucide-react';
import { useOps } from '../contexts/OpsContext';
import { Card, EmptyState, StatusBadge } from '../components/ui';

export const AgentActivityPage: React.FC = () => {
  const { traces } = useOps();
  const [agentFilter, setAgentFilter] = useState<string>('ALL');

  const agentNames = ['ALL', ...Array.from(new Set(traces.map((t) => t.agent_name)))];
  const filtered = agentFilter === 'ALL' ? traces : traces.filter((t) => t.agent_name === agentFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">Live Google ADK Agent Activity</h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            Real-time execution telemetry across Supervisor, Triage, Knowledge Retrieval, Diagnostic, Resolution, Validation, and Ticket agents.
          </p>
        </div>
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] text-xs font-medium"
        >
          {agentNames.map((name) => (
            <option key={name} value={name}>
              {name === 'ALL' ? 'All ADK Agents' : name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bot className="w-6 h-6" />}
          title="No Agent Traces Yet"
          description="Trigger an incident or demo scenario to observe real-time ADK agent tool calls and durations."
        />
      ) : (
        <Card className="p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DED0C0] text-[11px] uppercase tracking-wider text-[#806F63]">
                  <th className="py-2.5 px-3">Agent</th>
                  <th className="py-2.5 px-3">Incident</th>
                  <th className="py-2.5 px-3">Run</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Tool Calls</th>
                  <th className="py-2.5 px-3">Output Summary</th>
                  <th className="py-2.5 px-3 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0D2]">
                {filtered.map((tr) => (
                  <tr key={tr.trace_id} className="hover:bg-[#FAF5EE]">
                    <td className="py-3 px-3">
                      <p className="font-bold text-[#2C1E1A]">{tr.agent_name}</p>
                      <p className="text-[11px] text-[#806F63]">{tr.current_task}</p>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#4A3028]">{tr.incident_id}</td>
                    <td className="py-3 px-3 font-mono">#{tr.run_number}</td>
                    <td className="py-3 px-3">
                      <StatusBadge status={tr.status} />
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#765545]">
                      {tr.tool_calls.length ? tr.tool_calls.join(', ') : '—'}
                    </td>
                    <td className="py-3 px-3 max-w-md truncate font-mono text-[11px]">
                      {tr.error ? <span className="text-[#9B3B36]">{tr.error}</span> : tr.output_summary}
                    </td>
                    <td className="py-3 px-3 text-right font-mono">{tr.duration_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
