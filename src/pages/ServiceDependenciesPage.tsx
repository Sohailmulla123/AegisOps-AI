import React, { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Network, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import type { BlastRadiusReport } from '../types/ops';
import { Card, EmptyState } from '../components/ui';

export const ServiceDependenciesPage: React.FC = () => {
  const { token, hasPermission } = useAuth();
  const { topology, incidents, selectedIncidentId, setSelectedIncidentId, pushToast, refreshAll } = useOps();
  const canEdit = hasPermission('topology:write');

  const [blastReport, setBlastReport] = useState<BlastRadiusReport | null>(null);
  const [newNodeId, setNewNodeId] = useState('');
  const [newNodeLabel, setNewNodeLabel] = useState('');
  const [newNodeTeam, setNewNodeTeam] = useState('platform-sre');
  const [edgeSource, setEdgeSource] = useState('api-gateway');
  const [edgeTarget, setEdgeTarget] = useState('payment-service');

  const activeIncidentId = selectedIncidentId || incidents[0]?.incident_id || null;

  useEffect(() => {
    if (!token || !activeIncidentId) {
      setBlastReport(null);
      return;
    }
    opsApi
      .getBlastRadius(token, activeIncidentId)
      .then(setBlastReport)
      .catch(() => setBlastReport(null));
  }, [token, activeIncidentId, topology]);

  const impactedMap = useMemo(() => {
    const map: Record<string, string> = {};
    if (blastReport) {
      for (const comp of blastReport.affected_components) {
        map[comp.service_id] = comp.impact_direction;
      }
    }
    return map;
  }, [blastReport]);

  const { flowNodes, flowEdges } = useMemo(() => {
    if (!topology) return { flowNodes: [] as Node[], flowEdges: [] as Edge[] };

    const tierCols: Record<string, number> = {
      edge: 0,
      api: 1,
      service: 2,
      data: 3,
      external: 3,
    };
    const tierCounts: Record<number, number> = {};

    const nodes: Node[] = topology.nodes.map((n) => {
      const col = tierCols[n.tier] ?? 2;
      const row = tierCounts[col] || 0;
      tierCounts[col] = row + 1;

      const impact = impactedMap[n.id];
      let bg = '#FFFDF9';
      let border = '#DED0C0';
      let text = '#30231F';

      if (impact === 'origin') {
        bg = '#F7E8E6';
        border = '#9B3B36';
        text = '#9B3B36';
      } else if (impact === 'upstream_caller') {
        bg = '#F9EDE3';
        border = '#B85D2A';
        text = '#2C1E1A';
      } else if (impact === 'downstream_dependency') {
        bg = '#F8F1DF';
        border = '#A67B2E';
        text = '#2C1E1A';
      }

      return {
        id: n.id,
        position: { x: col * 240 + 30, y: row * 105 + 30 },
        data: {
          label: (
            <div className="text-left">
              <div className="text-xs font-bold">{n.label}</div>
              <div className="text-[10px] opacity-75 font-mono">
                {n.id} · {n.tier}
              </div>
              {impact && (
                <div className="text-[10px] font-semibold uppercase mt-0.5">
                  {impact.replace(/_/g, ' ')}
                </div>
              )}
            </div>
          ),
        },
        style: {
          background: bg,
          border: `2px solid ${border}`,
          color: text,
          borderRadius: '10px',
          padding: '8px 12px',
          width: 195,
          boxShadow: '0 2px 6px rgba(44,30,26,0.08)',
        },
      };
    });

    const edges: Edge[] = topology.edges.map((e) => {
      const isImpacted = impactedMap[e.source] && impactedMap[e.target];
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        animated: Boolean(isImpacted),
        markerEnd: { type: MarkerType.ArrowClosed, color: isImpacted ? '#B85D2A' : '#A58D79' },
        style: {
          stroke: isImpacted ? '#B85D2A' : '#A58D79',
          strokeWidth: isImpacted ? 2.5 : 1.5,
        },
      };
    });

    return { flowNodes: nodes, flowEdges: edges };
  }, [topology, impactedMap]);

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !topology || !canEdit) return;
    const cleanId = newNodeId.trim().toLowerCase().replace(/\s+/g, '-');
    if (!cleanId || topology.nodes.some((n) => n.id === cleanId)) {
      pushToast({ kind: 'warning', title: 'Invalid Service ID', message: 'Provide a unique service ID.' });
      return;
    }
    const updated = {
      ...topology,
      nodes: [
        ...topology.nodes,
        {
          id: cleanId,
          label: newNodeLabel.trim() || cleanId,
          tier: 'service',
          owner_team: newNodeTeam,
          criticality: 'medium',
          health_status: 'healthy',
        },
      ],
    };
    await opsApi.updateTopology(token, updated);
    await refreshAll();
    setNewNodeId('');
    setNewNodeLabel('');
    pushToast({ kind: 'success', title: 'Topology Updated', message: `Added service '${cleanId}'.` });
  };

  const handleAddEdge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !topology || !canEdit || edgeSource === edgeTarget) return;
    if (topology.edges.some((ed) => ed.source === edgeSource && ed.target === edgeTarget)) {
      pushToast({ kind: 'warning', title: 'Duplicate Edge', message: 'Dependency edge already exists.' });
      return;
    }
    const updated = {
      ...topology,
      edges: [
        ...topology.edges,
        {
          id: `e-${Date.now()}`,
          source: edgeSource,
          target: edgeTarget,
          relationship: 'depends_on',
          latency_impact: 'high',
        },
      ],
    };
    await opsApi.updateTopology(token, updated);
    await refreshAll();
    pushToast({
      kind: 'success',
      title: 'Dependency Added',
      message: `${edgeSource} -> ${edgeTarget} recorded.`,
    });
  };

  if (!topology) {
    return (
      <EmptyState
        icon={<Network className="w-6 h-6" />}
        title="Loading Topology"
        description="Fetching enterprise service dependency graph..."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">
            Service Dependencies & Incident Blast-Radius Analyzer
          </h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            Inspect cascading upstream & downstream impact paths and customize service topology live in memory.
          </p>
        </div>
        {incidents.length > 0 && (
          <select
            value={activeIncidentId || ''}
            onChange={(e) => setSelectedIncidentId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] text-xs font-mono"
          >
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                Blast Radius: {inc.incident_id} ({inc.service})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* React Flow Canvas */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-4 mb-3 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#F7E8E6] border border-[#9B3B36]" />
            Failure Origin
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#F9EDE3] border border-[#B85D2A]" />
            Impacted Upstream Caller
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#F8F1DF] border border-[#A67B2E]" />
            Downstream Dependency
          </span>
        </div>
        <div className="h-[440px] rounded-xl border border-[#DED0C0] bg-[#FAF5EE]">
          <ReactFlow nodes={flowNodes} edges={flowEdges} fitView>
            <Background color="#DED0C0" gap={20} />
            <Controls />
          </ReactFlow>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blast Radius Report */}
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#2C1E1A]">Blast-Radius Assessment</h3>
          {!blastReport ? (
            <p className="text-xs text-[#806F63]">
              Ingest or select an incident to highlight downstream and upstream blast radius.
            </p>
          ) : (
            <>
              <p className="text-xs text-[#4A3028] bg-[#FAF5EE] p-3 rounded-lg border border-[#DED0C0]">
                {blastReport.narrative_summary}
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {blastReport.affected_components.map((comp) => (
                  <div
                    key={`${comp.service_id}-${comp.impact_direction}`}
                    className="p-2.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#2C1E1A]">
                        {comp.label} ({comp.impact_direction.replace(/_/g, ' ')})
                      </span>
                      <span className="font-mono text-[11px] text-[#765545]">
                        hop={comp.hop_distance}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#806F63] mt-1">{comp.impact_reason}</p>
                    <p className="text-[10px] font-mono text-[#4A3028] mt-1">
                      Path: {comp.dependency_path.join(' -> ')}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* Topology Editor */}
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#2C1E1A]">Edit Service Topology (In-Memory)</h3>
          <form onSubmit={handleAddNode} className="space-y-2.5">
            <p className="text-xs font-semibold text-[#806F63]">Add Service Component</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="service-id"
                value={newNodeId}
                onChange={(e) => setNewNodeId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              />
              <input
                type="text"
                placeholder="Display Label"
                value={newNodeLabel}
                onChange={(e) => setNewNodeLabel(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              />
              <input
                type="text"
                placeholder="Owner Team"
                value={newNodeTeam}
                onChange={(e) => setNewNodeTeam(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={!canEdit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4A3028] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Add Service
            </button>
          </form>

          <form onSubmit={handleAddEdge} className="space-y-2.5 pt-3 border-t border-[#DED0C0]">
            <p className="text-xs font-semibold text-[#806F63]">Add Dependency Edge (Caller &rarr; Target)</p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={edgeSource}
                onChange={(e) => setEdgeSource(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              >
                {topology.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id}
                  </option>
                ))}
              </select>
              <select
                value={edgeTarget}
                onChange={(e) => setEdgeTarget(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              >
                {topology.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={!canEdit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAE0D2] text-[#4A3028] border border-[#DED0C0] text-xs font-semibold disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Connect Dependency
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
};
