import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  type Connection,
  type Edge,
  type Node,
  type NodeChangeset,
  type OnSelectionChangeParams,
} from '@xyflow/react';
import {
  LayoutGrid,
  Activity,
  Map as MapIcon,
  Tag,
  Copy,
  Trash2,
  ClipboardPaste,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useSoc } from '@/src/store/socStore';
import { PROTOCOL_META } from '@/src/domain/catalog';
import type { SignalProtocol } from '@/src/domain/types';
import { HardwareNode, type HardwareNodeData } from './HardwareNode';
import { SignalEdge, type SignalEdgeData } from './SignalEdge';
import { cn } from '@/src/lib/utils';

const nodeTypes = { hardware: HardwareNode };
const edgeTypes = { signal: SignalEdge };

export function SocCanvas() {
  const { state, dispatch, issues } = useSoc();
  const [legendOpen, setLegendOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    nodeId?: string;
  } | null>(null);

  const issueCountsByBlock = useMemo(() => {
    const map = new Map<string, { errors: number; warnings: number }>();
    for (const iss of issues) {
      if (!iss.blockId) continue;
      const entry = map.get(iss.blockId) ?? { errors: 0, warnings: 0 };
      if (iss.severity === 'error') entry.errors += 1;
      if (iss.severity === 'warning') entry.warnings += 1;
      map.set(iss.blockId, entry);
    }
    return map;
  }, [issues]);

  const rfNodes = useMemo<Node<HardwareNodeData>[]>(() => {
    const sorted = [...state.project.blocks].sort((a, b) => {
      if (a.kind === 'subsystem_group' && b.kind !== 'subsystem_group') return -1;
      if (b.kind === 'subsystem_group' && a.kind !== 'subsystem_group') return 1;
      return 0;
    });
    return sorted.map((block) => {
      const counts = issueCountsByBlock.get(block.id) ?? { errors: 0, warnings: 0 };
      return {
        id: block.id,
        type: 'hardware',
        position: block.position,
        selected: state.selectedBlockIds.includes(block.id),
        zIndex: block.kind === 'subsystem_group' ? -10 : 1,
        data: {
          block,
          errorCount: counts.errors,
          warningCount: counts.warnings,
        },
      };
    });
  }, [state.project.blocks, state.selectedBlockIds, issueCountsByBlock]);

  const [localNodes, setLocalNodes] = useState<Node<HardwareNodeData>[]>(rfNodes);

  useEffect(() => {
    setLocalNodes(rfNodes);
  }, [rfNodes]);

  const rfEdges = useMemo<Edge<SignalEdgeData>[]>(() => {
    return state.project.connections.map((conn) => ({
      id: conn.id,
      type: 'signal',
      source: conn.source,
      sourceHandle: conn.sourceHandle,
      target: conn.target,
      targetHandle: conn.targetHandle,
      data: {
        protocol: conn.protocol,
        label: conn.label,
        animateSignals: state.prefs.animateSignals,
        showLabels: state.prefs.showEdgeLabels,
      },
    }));
  }, [state.project.connections, state.prefs.animateSignals, state.prefs.showEdgeLabels]);

  const onNodesChange = useCallback(
    (changes: NodeChangeset<Node<HardwareNodeData>>) => {
      setLocalNodes((nds) => changes.applyTo(nds));
    },
    []
  );

  const onNodeDragStop = useCallback(
    (_event: MouseEvent | TouchEvent, node: Node<HardwareNodeData>) => {
      dispatch({
        type: 'MOVE_BLOCKS',
        updates: [{ id: node.id, position: { x: Math.round(node.position.x), y: Math.round(node.position.y) } }],
        recordHistory: true,
      });
    },
    [dispatch]
  );

  const onSelectionChange = useCallback(
    ({ nodes }: OnSelectionChangeParams) => {
      const ids = nodes.map((n) => n.id);
      const current = state.selectedBlockIds;
      if (ids.length === current.length && ids.every((id, i) => id === current[i])) {
        return;
      }
      dispatch({ type: 'SELECT_BLOCKS', ids });
    },
    [dispatch, state.selectedBlockIds]
  );

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return false;
      }
      const src = state.project.blocks.find((b) => b.id === connection.source);
      const tgt = state.project.blocks.find((b) => b.id === connection.target);
      if (!src || !tgt) return false;
      const srcPort = src.ports.find((p) => p.id === connection.sourceHandle);
      const tgtPort = tgt.ports.find((p) => p.id === connection.targetHandle);
      if (!srcPort || !tgtPort) return true;
      const busSet = new Set<SignalProtocol>(['wishbone', 'ibus', 'dbus', 'axi-lite']);
      if (busSet.has(srcPort.protocol) && busSet.has(tgtPort.protocol)) return true;
      return srcPort.protocol === tgtPort.protocol;
    },
    [state.project.blocks]
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;
      const src = state.project.blocks.find((b) => b.id === params.source);
      const srcPort = src?.ports.find((p) => p.id === params.sourceHandle);
      const protocol: SignalProtocol = srcPort?.protocol ?? 'wishbone';
      dispatch({
        type: 'ADD_CONNECTION',
        conn: {
          source: params.source,
          sourceHandle: params.sourceHandle ?? '',
          target: params.target,
          targetHandle: params.targetHandle ?? '',
          protocol,
          label: PROTOCOL_META[protocol].short,
        },
      });
    },
    [dispatch, state.project.blocks]
  );

  const onEdgesDelete = useCallback(
    (edgesToDelete: Edge[]) => {
      edgesToDelete.forEach((edge) => {
        dispatch({ type: 'DELETE_CONNECTION', id: edge.id });
      });
    },
    [dispatch]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedBlockIds.length > 0) {
        e.preventDefault();
        dispatch({ type: 'DELETE_BLOCKS', ids: state.selectedBlockIds });
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
        if (state.selectedBlockIds.length > 0) {
          dispatch({ type: 'COPY_SELECTED' });
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v') {
        if (state.clipboardBlock) {
          e.preventDefault();
          dispatch({ type: 'PASTE_CLIPBOARD' });
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [dispatch, state.selectedBlockIds, state.clipboardBlock]);

  return (
    <div
      data-testid="soc-canvas"
      className="relative flex-1 min-w-0 h-full bg-canvas"
      onClick={() => setContextMenu(null)}
    >
      {/* Minimal Floating Icon Capsule (crisp dark surface over solid plain canvas) */}
      <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-4 z-10 flex items-center gap-0.5 rounded-full border border-[#323b4b] bg-[#1a1f28] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
        <button
          type="button"
          onClick={() => dispatch({ type: 'AUTO_LAYOUT' })}
          title="Auto-layout blocks"
          aria-label="Auto-layout blocks"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#aeb8c9] transition-colors hover:bg-[#273040] hover:text-[#f8fafc] cursor-pointer"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-[#323b4b]" />
        <button
          type="button"
          onClick={() =>
            dispatch({ type: 'UPDATE_PREFS', patch: { animateSignals: !state.prefs.animateSignals } })
          }
          title={state.prefs.animateSignals ? 'Hide signal flow animation' : 'Show signal flow animation'}
          aria-label="Toggle signal flow animation"
          aria-pressed={state.prefs.animateSignals}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer',
            state.prefs.animateSignals
              ? 'bg-[#2a3852] text-[#93c5fd]'
              : 'text-[#aeb8c9] hover:bg-[#273040] hover:text-[#f8fafc]'
          )}
        >
          <Activity className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            dispatch({ type: 'UPDATE_PREFS', patch: { showEdgeLabels: !state.prefs.showEdgeLabels } })
          }
          title={state.prefs.showEdgeLabels ? 'Hide net labels' : 'Show net labels'}
          aria-label="Toggle edge protocol labels"
          aria-pressed={state.prefs.showEdgeLabels}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer',
            state.prefs.showEdgeLabels
              ? 'bg-[#2a3852] text-[#93c5fd]'
              : 'text-[#aeb8c9] hover:bg-[#273040] hover:text-[#f8fafc]'
          )}
        >
          <Tag className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            dispatch({ type: 'UPDATE_PREFS', patch: { showMinimap: !state.prefs.showMinimap } })
          }
          title={state.prefs.showMinimap ? 'Hide minimap' : 'Show minimap'}
          aria-label="Toggle minimap"
          aria-pressed={state.prefs.showMinimap}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer',
            state.prefs.showMinimap
              ? 'bg-[#2a3852] text-[#93c5fd]'
              : 'text-[#aeb8c9] hover:bg-[#273040] hover:text-[#f8fafc]'
          )}
        >
          <MapIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Collapsible Signal Legend Chip */}
      <div className="pointer-events-auto absolute bottom-4 left-4 z-10 hidden sm:block">
        <button
          type="button"
          onClick={() => setLegendOpen((v) => !v)}
          aria-expanded={legendOpen}
          className="flex items-center gap-1.5 rounded-full border border-[#323b4b] bg-[#1a1f28] px-3 py-1.5 text-[11px] font-medium text-[#cbd5e1] shadow-[0_4px_14px_rgba(0,0,0,0.4)] hover:text-[#f8fafc] cursor-pointer transition-colors"
        >
          <span>Legend</span>
          {legendOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
        </button>
        {legendOpen && (
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5 rounded-lg border border-[#323b4b] bg-[#1a1f28] p-2.5 text-[10px] font-medium text-[#d5deec] shadow-lg max-w-[240px]">
            {(['wishbone', 'ibus', 'dbus', 'clock', 'reset', 'irq', 'io'] as SignalProtocol[]).map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-1.5 w-3 rounded-full" style={{ backgroundColor: PROTOCOL_META[p].color }} />
                {PROTOCOL_META[p].short}
              </span>
            ))}
          </div>
        )}
      </div>

      <ReactFlow
        nodes={localNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onSelectionChange={onSelectionChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onEdgesDelete={onEdgesDelete}
        onNodeContextMenu={(e, node) => {
          e.preventDefault();
          dispatch({ type: 'SELECT_BLOCKS', ids: [node.id] });
          setContextMenu({ x: e.clientX, y: e.clientY, nodeId: node.id });
        }}
        onPaneContextMenu={(e) => {
          e.preventDefault();
          setContextMenu({ x: e.clientX, y: e.clientY });
        }}
        snapToGrid={state.prefs.snapToGrid}
        snapGrid={[state.prefs.snapGridSize, state.prefs.snapGridSize]}
        fitView
        fitViewOptions={{ padding: 0.28 }}
        deleteKeyCode={null}
        minZoom={0.35}
        maxZoom={1.75}
      >
        {state.prefs.gridStyle !== 'none' && (
          <Background
            variant={state.prefs.gridStyle === 'dots' ? BackgroundVariant.Dots : BackgroundVariant.Lines}
            gap={state.prefs.gridGap}
            size={state.prefs.gridStyle === 'dots' ? 1.15 : 1}
            color={state.prefs.gridStyle === 'dots' ? '#2c3340' : '#1f2530'}
          />
        )}
        <Controls position="bottom-right" showInteractive={false} />
        {state.prefs.showMinimap && (
          <MiniMap
            position="bottom-right"
            style={{ marginBottom: 112, width: 148, height: 94 }}
            nodeColor={(n) => {
              const d = n.data as HardwareNodeData;
              if (d?.block?.kind === 'subsystem_group') return 'transparent';
              return '#435066';
            }}
            maskColor="rgba(9, 11, 16, 0.72)"
          />
        )}
      </ReactFlow>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 w-44 rounded-lg border border-border bg-popover p-1 shadow-lg text-xs text-popover-foreground backdrop-blur-md"
          style={{ left: Math.min(contextMenu.x, window.innerWidth - 190), top: Math.min(contextMenu.y, window.innerHeight - 160) }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.nodeId ? (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 hover:bg-muted cursor-pointer"
                onClick={() => {
                  dispatch({ type: 'DUPLICATE_BLOCK', id: contextMenu.nodeId! });
                  setContextMenu(null);
                }}
              >
                <Copy className="h-3.5 w-3.5" /> Duplicate block
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-destructive hover:bg-muted cursor-pointer"
                onClick={() => {
                  dispatch({ type: 'DELETE_BLOCKS', ids: [contextMenu.nodeId!] });
                  setContextMenu(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete block
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 hover:bg-muted cursor-pointer"
                onClick={() => {
                  dispatch({ type: 'AUTO_LAYOUT' });
                  setContextMenu(null);
                }}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Auto layout
              </button>
              <button
                type="button"
                disabled={!state.clipboardBlock}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 hover:bg-muted disabled:opacity-40 cursor-pointer"
                onClick={() => {
                  dispatch({ type: 'PASTE_CLIPBOARD' });
                  setContextMenu(null);
                }}
              >
                <ClipboardPaste className="h-3.5 w-3.5" /> Paste block
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
