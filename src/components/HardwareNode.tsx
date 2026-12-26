import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Cpu,
  Network,
  HardDrive,
  Terminal,
  Clock,
  RotateCcw,
  Cable,
  Bug,
  Layers,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import { CATEGORY_META, PROTOCOL_META } from '@/src/domain/catalog';
import type { BlockCategory, SocBlockConfig } from '@/src/domain/types';
import { cn, formatBytes, formatHex } from '@/src/lib/utils';

export interface HardwareNodeData extends Record<string, unknown> {
  block: SocBlockConfig;
  errorCount: number;
  warningCount: number;
  onQuickInspect?: (id: string) => void;
}

const CATEGORY_ICONS: Record<BlockCategory, React.FC<{ className?: string }>> = {
  cpu: Cpu,
  bus: Network,
  memory: HardDrive,
  peripheral: Terminal,
  clock: Clock,
  reset: RotateCcw,
  io: Cable,
  debug: Bug,
  group: Layers,
};

function toPosition(side: 'left' | 'right' | 'top' | 'bottom'): Position {
  switch (side) {
    case 'left':
      return Position.Left;
    case 'right':
      return Position.Right;
    case 'top':
      return Position.Top;
    case 'bottom':
      return Position.Bottom;
  }
}

export function HardwareNode({ data, selected }: NodeProps) {
  const { block, errorCount, warningCount } = data as HardwareNodeData;

  if (block.kind === 'subsystem_group') {
    return (
      <div
        className={cn(
          'rounded-xl border border-dashed border-[#343e50] bg-[#161a22]/85 transition-colors',
          selected && 'border-[#60a5fa] ring-1 ring-[#60a5fa]/35'
        )}
        style={{ width: block.width ?? 280, height: block.height ?? 300 }}
      >
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-dashed border-[#2d3646]">
          <span className="text-[11px] font-medium tracking-tight text-[#cbd5e1] truncate">
            {block.name}
          </span>
          <span className="text-[10px] font-mono text-[#94a3b8]">Subsystem</span>
        </div>
      </div>
    );
  }

  const meta = CATEGORY_META[block.category];
  const Icon = CATEGORY_ICONS[block.category];

  const bySide = {
    left: block.ports.filter((p) => p.side === 'left'),
    right: block.ports.filter((p) => p.side === 'right'),
    top: block.ports.filter((p) => p.side === 'top'),
    bottom: block.ports.filter((p) => p.side === 'bottom'),
  };

  const primaryMeta =
    block.baseAddress !== undefined && block.sizeBytes !== undefined
      ? `${formatHex(block.baseAddress)} · ${formatBytes(block.sizeBytes)}`
      : block.kind === 'clock_gen'
        ? `${Number(block.params.inputMhz ?? 27)} → ${Number(block.params.outputMhz ?? 27)} MHz`
        : block.category === 'cpu'
          ? `${String(block.params.isaExtensions ?? 'RV32I')} · ${String(block.params.variant ?? 'minimal')}`
          : block.subtitle ?? meta.label;

  return (
    <div
      className={cn(
        'relative min-w-[196px] max-w-[236px] rounded-[10px] border bg-[#1c212b] text-[#f1f5f9] transition-all duration-150',
        selected
          ? 'border-[#60a5fa] ring-2 ring-[#60a5fa]/30 shadow-[0_10px_28px_rgba(0,0,0,0.52)]'
          : 'border-[#343d4d] hover:border-[#4d5970] shadow-[0_4px_14px_rgba(0,0,0,0.34)]'
      )}
    >
      <div className="px-3 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#3a4457] bg-[#262d3b] text-[#e2e8f0]">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-semibold tracking-tight text-[#f8fafc] truncate leading-tight">
                {block.name}
              </div>
              <div className="text-[10px] text-[#aeb8c9] truncate mt-0.5">
                {meta.label}
                {block.clockDomain ? ` · ${block.clockDomain}` : ''}
                {block.irqNumber !== undefined ? ` · IRQ ${block.irqNumber}` : ''}
              </div>
            </div>
          </div>

          {(errorCount > 0 || warningCount > 0) && (
            <span
              className={cn(
                'shrink-0 flex items-center mt-0.5',
                errorCount > 0 ? 'text-red-400' : 'text-amber-400'
              )}
              title={
                errorCount > 0
                  ? `${errorCount} validation error(s)`
                  : `${warningCount} validation warning(s)`
              }
            >
              {errorCount > 0 ? (
                <AlertCircle className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
            </span>
          )}
        </div>

        <div className="mt-2.5 pt-2 border-t border-[#2c3444] flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-[#c4cddc] tabular-nums truncate">
            {primaryMeta}
          </span>
        </div>
      </div>

      {/* Typed directional ports */}
      {(['left', 'right', 'top', 'bottom'] as const).map((side) => {
        const list = bySide[side];
        return list.map((port, idx) => {
          const pct = ((idx + 1) / (list.length + 1)) * 100;
          const color = PROTOCOL_META[port.protocol].color;
          const isHorizontal = side === 'left' || side === 'right';
          const handleType =
            port.direction === 'input' || (port.direction === 'bidirectional' && port.id.endsWith('_in'))
              ? 'target'
              : 'source';
          const style: React.CSSProperties = isHorizontal
            ? { top: `${pct}%`, backgroundColor: color }
            : { left: `${pct}%`, backgroundColor: color };

          return (
            <Handle
              key={port.id}
              id={port.id}
              type={handleType}
              position={toPosition(side)}
              style={style}
              title={`${port.label} (${PROTOCOL_META[port.protocol].label}, ${port.direction})`}
            />
          );
        });
      })}
    </div>
  );
}
