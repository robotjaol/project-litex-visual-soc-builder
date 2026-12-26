import React from 'react';
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type EdgeProps } from '@xyflow/react';
import { PROTOCOL_META } from '@/src/domain/catalog';
import type { SignalProtocol } from '@/src/domain/types';

export interface SignalEdgeData extends Record<string, unknown> {
  protocol: SignalProtocol;
  label?: string;
  animateSignals?: boolean;
  showLabels?: boolean;
}

const DARK_CANVAS_EDGE_COLORS: Record<SignalProtocol, string> = {
  wishbone: '#60a5fa',
  'axi-lite': '#a5b4fc',
  ibus: '#38bdf8',
  dbus: '#2dd4bf',
  clock: '#f5b056',
  reset: '#f07178',
  irq: '#c084fc',
  io: '#94a3b8',
  debug: '#cbd5e1',
};

export function SignalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}: EdgeProps) {
  const edgeData = (data ?? { protocol: 'wishbone' }) as SignalEdgeData;
  const fallback = PROTOCOL_META[edgeData.protocol]?.color ?? '#5b8def';
  const strokeColor = DARK_CANVAS_EDGE_COLORS[edgeData.protocol] ?? fallback;

  const isAnimated = Boolean(
    edgeData.animateSignals &&
      (edgeData.protocol === 'wishbone' ||
        edgeData.protocol === 'ibus' ||
        edgeData.protocol === 'dbus' ||
        edgeData.protocol === 'axi-lite' ||
        edgeData.protocol === 'clock')
  );

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 10,
  });

  const strokeWidth = selected
    ? 2.4
    : edgeData.protocol === 'ibus' || edgeData.protocol === 'dbus' || edgeData.protocol === 'wishbone'
      ? 1.75
      : 1.4;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth,
          opacity: selected ? 1 : 0.86,
        }}
        className={isAnimated ? 'signal-edge-animated' : undefined}
      />
      {edgeData.showLabels && edgeData.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
            }}
            className="rounded border border-[#3a4354] bg-[#1c212b] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#e2e8f0] shadow-sm"
          >
            {edgeData.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
