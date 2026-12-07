import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import type { IncidentReplayResponse } from '../types/ops';
import { Card, EmptyState, StatusBadge } from '../components/ui';

export const IncidentReplayPage: React.FC = () => {
  const { token } = useAuth();
  const { incidents, selectedIncidentId, setSelectedIncidentId } = useOps();
  const activeId = selectedIncidentId || incidents[0]?.incident_id || null;

  const [replay, setReplay] = useState<IncidentReplayResponse | null>(null);
  const [cursor, setCursor] = useState<number>(0);

  useEffect(() => {
    if (!token || !activeId) {
      setReplay(null);
      return;
    }
    opsApi
      .getReplay(token, activeId)
      .then((res) => {
        setReplay(res);
        setCursor(Math.max(0, res.events.length - 1));
      })
      .catch(() => setReplay(null));
  }, [token, activeId, incidents]);

  if (!activeId || !replay) {
    return (
      <EmptyState
        icon={<RotateCcw className="w-6 h-6" />}
        title="No Recorded Session Replay Available"
        description="Once an incident is ingested and investigated in the current session, its actual recorded timeline can be replayed step-by-step here."
      />
    );
  }

  const currentEvent = replay.events[cursor] || replay.events[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">Incident Replay Engine</h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            Step through actual recorded session events, inspect agent decisions, and compare initial vs final diagnoses.
          </p>
        </div>
        <select
          value={activeId}
          onChange={(e) => setSelectedIncidentId(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FFFDF9] text-xs font-mono"
        >
          {incidents.map((inc) => (
            <option key={inc.incident_id} value={inc.incident_id}>
              {inc.incident_id} ({inc.service})
            </option>
          ))}
        </select>
      </div>

      {/* Initial vs Final Diagnosis Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63]">
            Initial Diagnosis (Run #1)
          </p>
          <p className="text-xs text-[#30231F] mt-1.5">
            {replay.initial_diagnosis_summary || 'Awaiting diagnosis.'}
          </p>
          {replay.initial_confidence != null && (
            <p className="text-xs font-mono text-[#765545] mt-2">
              Confidence: {Math.round(replay.initial_confidence * 100)}%
            </p>
          )}
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63]">
            Final Diagnosis (Latest Run)
          </p>
          <p className="text-xs text-[#30231F] mt-1.5">
            {replay.final_diagnosis_summary || 'Awaiting diagnosis.'}
          </p>
          {replay.final_confidence != null && (
            <p className="text-xs font-mono text-[#4A3028] mt-2">
              Confidence: {Math.round(replay.final_confidence * 100)}%
            </p>
          )}
        </Card>
      </div>

      {replay.failed_steps.length > 0 && (
        <Card className="p-4 bg-[#F7E8E6]/60 border-[#E3BDB9]">
          <p className="text-xs font-bold text-[#9B3B36] mb-1">Detected Failed Steps During Session</p>
          <ul className="list-disc list-inside text-xs text-[#9B3B36] space-y-1">
            {replay.failed_steps.map((fs, i) => (
              <li key={i}>{fs}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* Timeline Stepper */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#2C1E1A]">
            Recorded Event Scrubber ({cursor + 1} / {replay.events.length})
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCursor((c) => Math.max(0, c - 1))}
              disabled={cursor <= 0}
              className="p-1.5 rounded-lg bg-[#EAE0D2] text-[#4A3028] disabled:opacity-40"
              aria-label="Previous replay event"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(0, replay.events.length - 1)}
              value={cursor}
              onChange={(e) => setCursor(Number(e.target.value))}
              className="w-44 accent-[#4A3028]"
            />
            <button
              onClick={() => setCursor((c) => Math.min(replay.events.length - 1, c + 1))}
              disabled={cursor >= replay.events.length - 1}
              className="p-1.5 rounded-lg bg-[#EAE0D2] text-[#4A3028] disabled:opacity-40"
              aria-label="Next replay event"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {currentEvent && (
          <div className="p-4 rounded-xl bg-[#FAF5EE] border border-[#DED0C0] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#4A3028]">
                  #{currentEvent.sequence_number} · {currentEvent.stage}
                </span>
                <StatusBadge status={currentEvent.status} />
              </div>
              <span className="text-[11px] text-[#806F63]">
                {currentEvent.agent_or_actor} · {new Date(currentEvent.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <p className="text-xs text-[#2C1E1A]">{currentEvent.summary}</p>
            <pre className="text-[11px] font-mono bg-[#FFFDF9] p-2.5 rounded border border-[#EAE0D2] overflow-x-auto">
              {JSON.stringify(currentEvent.payload, null, 2)}
            </pre>
          </div>
        )}

        <div className="space-y-1.5 max-h-64 overflow-y-auto pt-2 border-t border-[#DED0C0]">
          {replay.events.map((ev, idx) => (
            <button
              key={ev.replay_event_id}
              onClick={() => setCursor(idx)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                idx === cursor
                  ? 'bg-[#4A3028] text-[#FFFDF9]'
                  : 'bg-[#FAF5EE] hover:bg-[#EAE0D2] text-[#30231F]'
              }`}
            >
              <span className="truncate">
                <strong className="font-mono">#{ev.sequence_number}</strong> [{ev.stage}] {ev.summary}
              </span>
              <span className="text-[10px] opacity-80 shrink-0">{ev.agent_or_actor}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
};
