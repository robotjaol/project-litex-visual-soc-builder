import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { createBlockFromCatalog } from '../domain/catalog';
import { createTangNano9kVexRiscvPreset } from '../domain/presets';
import { buildMemoryRegions, validateProject } from '../domain/validation';
import { estimateProjectResources } from '../domain/resources';
import { generateProjectFiles } from '../domain/codegen';
import { createInitialBuildStages, simulateBuildStage } from '../domain/buildPipeline';
import type {
  BlockKind,
  BuildStageId,
  BuildStageState,
  GeneratedFile,
  MemoryRegion,
  PinConstraint,
  ResourceSummary,
  SignalProtocol,
  SocBlockConfig,
  SocConnection,
  SocProject,
  ValidationIssue,
  WorkspaceView,
} from '../domain/types';

const STORAGE_KEY = 'litex-visual-soc-builder:v1:project';
const PREFS_KEY = 'litex-visual-soc-builder:v1:prefs';
const MAX_HISTORY = 40;

export interface WorkspacePrefs {
  theme: 'light' | 'dark';
  gridStyle: 'lines' | 'dots' | 'none';
  gridGap: number;
  animateSignals: boolean;
  showMinimap: boolean;
  showEdgeLabels: boolean;
  snapToGrid: boolean;
  snapGridSize: number;
  railExpanded: boolean;
  libraryOpen: boolean;
  inspectorOpen: boolean;
  prefsVersion?: number;
}

export const DEFAULT_PREFS: WorkspacePrefs = {
  theme: 'light',
  gridStyle: 'none',
  gridGap: 24,
  animateSignals: true,
  showMinimap: false,
  showEdgeLabels: true,
  snapToGrid: true,
  snapGridSize: 16,
  railExpanded: false,
  libraryOpen: true,
  inspectorOpen: true,
  prefsVersion: 2,
};

interface State {
  mode: 'landing' | 'builder';
  activeView: WorkspaceView;
  project: SocProject;
  past: SocProject[];
  future: SocProject[];
  selectedBlockIds: string[];
  clipboardBlock: SocBlockConfig | null;
  prefs: WorkspacePrefs;
  buildStages: BuildStageState[];
  isBuildRunning: boolean;
  toastMessage: string | null;
}

type Action =
  | { type: 'SET_MODE'; mode: 'landing' | 'builder' }
  | { type: 'SET_VIEW'; view: WorkspaceView }
  | { type: 'SELECT_BLOCKS'; ids: string[] }
  | { type: 'UPDATE_PROJECT_META'; patch: Partial<Pick<SocProject, 'name' | 'description' | 'busTopology' | 'primaryClockMhz' | 'uartBaudRate'>> }
  | { type: 'LOAD_PROJECT'; project: SocProject; pushHistory?: boolean }
  | { type: 'ADD_BLOCK'; kind: BlockKind; position?: { x: number; y: number } }
  | { type: 'UPDATE_BLOCK'; id: string; patch: Partial<SocBlockConfig>; recordHistory?: boolean }
  | { type: 'UPDATE_BLOCK_PARAMS'; id: string; params: Record<string, string | number | boolean> }
  | { type: 'MOVE_BLOCKS'; updates: Array<{ id: string; position: { x: number; y: number } }>; recordHistory?: boolean }
  | { type: 'DELETE_BLOCKS'; ids: string[] }
  | { type: 'DUPLICATE_BLOCK'; id: string }
  | { type: 'COPY_SELECTED' }
  | { type: 'PASTE_CLIPBOARD' }
  | { type: 'ADD_CONNECTION'; conn: Omit<SocConnection, 'id'> }
  | { type: 'DELETE_CONNECTION'; id: string }
  | { type: 'AUTO_LAYOUT' }
  | { type: 'SWITCH_CPU_CORE'; targetKind: 'vexriscv' | 'picorv32'; params?: Record<string, string | number | boolean> }
  | { type: 'UPSERT_PIN'; pin: PinConstraint }
  | { type: 'DELETE_PIN'; id: string }
  | { type: 'CONFIRM_ALL_PINS' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'UPDATE_PREFS'; patch: Partial<WorkspacePrefs> }
  | { type: 'RESET_PREFS' }
  | { type: 'SET_BUILD_STAGES'; stages: BuildStageState[]; isRunning?: boolean }
  | { type: 'RESET_BUILD' }
  | { type: 'SET_TOAST'; message: string | null }
  | { type: 'APPLY_SYNTHESIS_SNAPSHOT' };

function loadInitialProject(): SocProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SocProject;
      if (parsed && parsed.schemaVersion === 1 && Array.isArray(parsed.blocks)) {
        return parsed;
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return createTangNano9kVexRiscvPreset();
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function loadInitialPrefs(): WorkspacePrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorkspacePrefs>;
      const migratedGridStyle =
        parsed.prefsVersion === 2 && parsed.gridStyle ? parsed.gridStyle : 'none';
      return {
        ...DEFAULT_PREFS,
        ...parsed,
        gridStyle: migratedGridStyle,
        prefsVersion: 2,
        gridGap: clampNumber(parsed.gridGap, 12, 48, DEFAULT_PREFS.gridGap),
        snapGridSize: clampNumber(parsed.snapGridSize, 4, 32, DEFAULT_PREFS.snapGridSize),
      };
    }
  } catch {
    // Ignore invalid prefs
  }
  return DEFAULT_PREFS;
}

function commitProject(state: State, nextProject: SocProject): State {
  const stamped: SocProject = { ...nextProject, updatedAt: new Date().toISOString() };
  return {
    ...state,
    past: [...state.past.slice(-(MAX_HISTORY - 1)), state.project],
    future: [],
    project: stamped,
  };
}

function computeAutoLayout(blocks: SocBlockConfig[]): SocBlockConfig[] {
  const cols: Record<string, { x: number; y: number; stepY: number }> = {
    crg: { x: 64, y: 80, stepY: 145 },
    cpu: { x: 375, y: 120, stepY: 170 },
    bus: { x: 660, y: 120, stepY: 165 },
    mem: { x: 960, y: 30, stepY: 125 },
    periph: { x: 960, y: 290, stepY: 125 },
    io: { x: 1270, y: 260, stepY: 150 },
  };
  const next = { ...Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, v.y])) };

  return blocks.map((b) => {
    if (b.kind === 'subsystem_group') {
      return { ...b, position: { x: 40, y: 30 }, width: 280, height: 310 };
    }
    let key: keyof typeof cols = 'periph';
    if (b.category === 'clock' || b.category === 'reset') key = 'crg';
    else if (b.category === 'cpu' || b.category === 'debug') key = 'cpu';
    else if (b.category === 'bus') key = 'bus';
    else if (b.category === 'memory') key = 'mem';
    else if (b.kind === 'irq_ctrl') key = 'cpu';
    else if (b.category === 'io') key = 'io';

    const y = next[key];
    next[key] += cols[key].stepY;
    return {
      ...b,
      position: { x: cols[key].x, y: b.kind === 'irq_ctrl' ? 370 : y },
    };
  });
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.mode };
    case 'SET_VIEW':
      return { ...state, activeView: action.view, mode: 'builder' };
    case 'SELECT_BLOCKS':
      return { ...state, selectedBlockIds: action.ids };
    case 'UPDATE_PROJECT_META': {
      let blocks = state.project.blocks;
      if (action.patch.primaryClockMhz !== undefined || action.patch.uartBaudRate !== undefined) {
        blocks = blocks.map((b) => {
          if (b.kind === 'clock_gen' && action.patch.primaryClockMhz !== undefined) {
            const mhz = action.patch.primaryClockMhz;
            const needsPll = Math.abs(mhz - 27) > 0.05;
            return {
              ...b,
              params: { ...b.params, outputMhz: mhz, enableRpll: needsPll, usePll: needsPll },
              subtitle: `${mhz.toFixed(mhz % 1 === 0 ? 0 : 1)} MHz sys`,
            };
          }
          if (b.kind === 'uart' && action.patch.uartBaudRate !== undefined) {
            const baud = action.patch.uartBaudRate;
            return {
              ...b,
              params: { ...b.params, baudRate: baud },
              subtitle: `${baud} baud · IRQ ${b.irqNumber ?? 0}`,
            };
          }
          return b;
        });
      }
      return commitProject(state, { ...state.project, ...action.patch, blocks });
    }
    case 'LOAD_PROJECT': {
      const next = action.pushHistory ? commitProject(state, action.project) : { ...state, project: action.project, past: [], future: [] };
      return {
        ...next,
        selectedBlockIds: [],
        buildStages: createInitialBuildStages(),
        isBuildRunning: false,
      };
    }
    case 'ADD_BLOCK': {
      const offset = (state.project.blocks.length % 6) * 28;
      const pos = action.position ?? { x: 640 + offset, y: 340 + offset };
      const block = createBlockFromCatalog(action.kind, state.project.blocks, pos);

      // Automatically seed pin constraints for external signals if none exist yet
      const newPins: PinConstraint[] = [];
      if (block.externalSignals) {
        block.externalSignals.forEach((sig, i) => {
          const exists = state.project.pinConstraints.some((p) => p.signalName === sig);
          if (!exists) {
            newPins.push({
              id: `pin_${block.id}_${i}`,
              signalName: sig,
              blockId: block.id,
              pin: 'UNASSIGNED',
              ioStandard: 'LVCMOS33',
              bank: null,
              direction: sig.includes('rx') || sig.includes('miso') ? 'IN' : sig.includes('sda') ? 'INOUT' : 'OUT',
              pullMode: sig.includes('rx') || sig.includes('sda') || sig.includes('scl') ? 'UP' : 'NONE',
              boardFunction: `${block.name} signal`,
              verification: 'unverified',
              notes: 'Assign physical Tang Nano 9K pin in Board & Pins workspace.',
            });
          }
        });
      }

      const nextState = commitProject(state, {
        ...state.project,
        blocks: [...state.project.blocks, block],
        pinConstraints: [...state.project.pinConstraints, ...newPins],
      });
      return { ...nextState, selectedBlockIds: [block.id], toastMessage: `Added ${block.name}` };
    }
    case 'UPDATE_BLOCK': {
      const blocks = state.project.blocks.map((b) =>
        b.id === action.id ? { ...b, ...action.patch } : b
      );
      if (action.recordHistory === false) {
        return { ...state, project: { ...state.project, blocks, updatedAt: new Date().toISOString() } };
      }
      return commitProject(state, { ...state.project, blocks });
    }
    case 'UPDATE_BLOCK_PARAMS': {
      const blocks = state.project.blocks.map((b) => {
        if (b.id !== action.id) return b;
        const merged = { ...b.params, ...action.params };
        let subtitle = b.subtitle;
        if (b.category === 'cpu') {
          subtitle = `${merged.isaExtensions ?? 'RV32I'} · ${merged.variant ?? 'minimal'}`;
        } else if (b.kind === 'clock_gen') {
          subtitle = `${Number(merged.outputMhz ?? 27).toFixed(1)} MHz sys`;
        } else if (b.kind === 'uart') {
          subtitle = `${merged.baudRate ?? 115200} baud · IRQ ${b.irqNumber ?? 0}`;
        } else if (b.kind === 'gpio') {
          subtitle = `${merged.width ?? 4}-bit ${merged.mode ?? 'output'}`;
        }
        return { ...b, params: merged, subtitle };
      });
      const updatedBlock = blocks.find((b) => b.id === action.id);
      const clockPatch =
        updatedBlock?.kind === 'clock_gen' && action.params.outputMhz !== undefined
          ? { primaryClockMhz: Number(action.params.outputMhz) }
          : {};
      const uartPatch =
        updatedBlock?.kind === 'uart' && action.params.baudRate !== undefined
          ? { uartBaudRate: Number(action.params.baudRate) }
          : {};
      return commitProject(state, { ...state.project, blocks, ...clockPatch, ...uartPatch });
    }
    case 'MOVE_BLOCKS': {
      const map = new Map(action.updates.map((u) => [u.id, u.position]));
      const blocks = state.project.blocks.map((b) =>
        map.has(b.id) ? { ...b, position: map.get(b.id)! } : b
      );
      if (action.recordHistory === false) {
        return { ...state, project: { ...state.project, blocks } };
      }
      return commitProject(state, { ...state.project, blocks });
    }
    case 'DELETE_BLOCKS': {
      const idSet = new Set(action.ids);
      const blocks = state.project.blocks.filter((b) => !idSet.has(b.id));
      const connections = state.project.connections.filter(
        (c) => !idSet.has(c.source) && !idSet.has(c.target)
      );
      const pinConstraints = state.project.pinConstraints.filter((p) => !idSet.has(p.blockId));
      const next = commitProject(state, { ...state.project, blocks, connections, pinConstraints });
      return {
        ...next,
        selectedBlockIds: state.selectedBlockIds.filter((id) => !idSet.has(id)),
        toastMessage: `Removed ${idSet.size} block${idSet.size === 1 ? '' : 's'}`,
      };
    }
    case 'DUPLICATE_BLOCK': {
      const orig = state.project.blocks.find((b) => b.id === action.id);
      if (!orig) return state;
      const copy: SocBlockConfig = {
        ...orig,
        id: `${orig.kind}_${Date.now().toString(36)}`,
        name: `${orig.name} Copy`,
        position: { x: orig.position.x + 36, y: orig.position.y + 36 },
        baseAddress: orig.memoryType === 'csr' && orig.baseAddress !== undefined ? orig.baseAddress + 0x800 : orig.baseAddress,
        irqNumber: orig.irqNumber !== undefined ? orig.irqNumber + 1 : undefined,
        params: { ...orig.params },
        ports: orig.ports.map((p) => ({ ...p })),
      };
      const next = commitProject(state, { ...state.project, blocks: [...state.project.blocks, copy] });
      return { ...next, selectedBlockIds: [copy.id], toastMessage: `Duplicated ${orig.name}` };
    }
    case 'COPY_SELECTED': {
      const firstId = state.selectedBlockIds[0];
      const block = state.project.blocks.find((b) => b.id === firstId);
      if (!block) return state;
      return { ...state, clipboardBlock: structuredClone(block), toastMessage: `Copied ${block.name}` };
    }
    case 'PASTE_CLIPBOARD': {
      if (!state.clipboardBlock) return state;
      const orig = state.clipboardBlock;
      const copy: SocBlockConfig = {
        ...orig,
        id: `${orig.kind}_${Date.now().toString(36)}`,
        name: `${orig.name} Copy`,
        position: { x: orig.position.x + 42, y: orig.position.y + 42 },
        baseAddress: orig.memoryType === 'csr' && orig.baseAddress !== undefined ? orig.baseAddress + 0x800 : orig.baseAddress,
        irqNumber: orig.irqNumber !== undefined ? orig.irqNumber + 1 : undefined,
        params: { ...orig.params },
        ports: orig.ports.map((p) => ({ ...p })),
      };
      const next = commitProject(state, { ...state.project, blocks: [...state.project.blocks, copy] });
      return { ...next, selectedBlockIds: [copy.id], toastMessage: `Pasted ${copy.name}` };
    }
    case 'ADD_CONNECTION': {
      const exists = state.project.connections.some(
        (c) =>
          c.source === action.conn.source &&
          c.target === action.conn.target &&
          c.sourceHandle === action.conn.sourceHandle &&
          c.targetHandle === action.conn.targetHandle
      );
      if (exists) return state;
      const id = `e_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      return commitProject(state, {
        ...state.project,
        connections: [...state.project.connections, { id, ...action.conn }],
      });
    }
    case 'DELETE_CONNECTION':
      return commitProject(state, {
        ...state.project,
        connections: state.project.connections.filter((c) => c.id !== action.id),
      });
    case 'AUTO_LAYOUT':
      return {
        ...commitProject(state, { ...state.project, blocks: computeAutoLayout(state.project.blocks) }),
        toastMessage: 'Applied automatic architecture layout',
      };
    case 'SWITCH_CPU_CORE': {
      const existingCpu = state.project.blocks.find((b) => b.category === 'cpu');
      const bus = state.project.blocks.find((b) => b.kind === 'wishbone_interconnect');
      if (!existingCpu) {
        return reducer(state, { type: 'ADD_BLOCK', kind: action.targetKind, position: { x: 375, y: 120 } });
      }
      const nextKind = action.targetKind;
      const isPico = nextKind === 'picorv32';
      const defaultIsa = action.params?.compressed
        ? action.params?.mulDiv
          ? 'RV32IMC'
          : 'RV32IC'
        : action.params?.mulDiv
          ? 'RV32IM'
          : 'RV32I';
      const nextParams: Record<string, string | number | boolean> = {
        ...existingCpu.params,
        ...action.params,
        isaExtensions: (action.params?.isaExtensions as string) ?? (isPico ? 'RV32IMC' : defaultIsa),
      };
      const nextPorts = isPico
        ? [
            { id: 'clk_in', label: 'clk', direction: 'input' as const, protocol: 'clock' as const, side: 'top' as const },
            { id: 'rst_in', label: 'rst', direction: 'input' as const, protocol: 'reset' as const, side: 'top' as const },
            { id: 'irq_in', label: 'irq', direction: 'input' as const, protocol: 'irq' as const, side: 'bottom' as const },
            { id: 'wb_out', label: 'wb', direction: 'output' as const, protocol: 'wishbone' as const, side: 'right' as const },
          ]
        : [
            { id: 'clk_in', label: 'clk', direction: 'input' as const, protocol: 'clock' as const, side: 'top' as const },
            { id: 'rst_in', label: 'rst', direction: 'input' as const, protocol: 'reset' as const, side: 'top' as const },
            { id: 'irq_in', label: 'irq', direction: 'input' as const, protocol: 'irq' as const, side: 'bottom' as const },
            { id: 'ibus_out', label: 'ibus', direction: 'output' as const, protocol: 'ibus' as const, side: 'right' as const },
            { id: 'dbus_out', label: 'dbus', direction: 'output' as const, protocol: 'dbus' as const, side: 'right' as const },
            { id: 'dbg_in', label: 'jtag', direction: 'input' as const, protocol: 'debug' as const, side: 'left' as const },
          ];
      const blocks = state.project.blocks.map((b) =>
        b.id === existingCpu.id
          ? {
              ...b,
              kind: nextKind,
              name: isPico ? 'PicoRV32 Core' : 'VexRiscv Core',
              subtitle: `${String(nextParams.isaExtensions)} · ${String(nextParams.variant ?? 'minimal')}`,
              litexClass: isPico
                ? 'litex.soc.cores.cpu.picorv32.core.PicoRV32'
                : 'litex.soc.cores.cpu.vexriscv.core.VexRiscv',
              ports: nextPorts,
              params: nextParams,
            }
          : b
      );
      let connections = state.project.connections.filter(
        (c) => !(c.source === existingCpu.id && (c.protocol === 'ibus' || c.protocol === 'dbus' || c.protocol === 'wishbone'))
      );
      if (bus) {
        if (isPico) {
          connections = [
            ...connections,
            { id: `e_cpu_wb_${Date.now().toString(36)}`, source: existingCpu.id, sourceHandle: 'wb_out', target: bus.id, targetHandle: 'wb_in', protocol: 'wishbone', label: 'WB Master' },
          ];
        } else {
          connections = [
            ...connections,
            { id: `e_cpu_ib_${Date.now().toString(36)}`, source: existingCpu.id, sourceHandle: 'ibus_out', target: bus.id, targetHandle: 'ibus_in', protocol: 'ibus', label: 'I-Bus' },
            { id: `e_cpu_db_${Date.now().toString(36)}`, source: existingCpu.id, sourceHandle: 'dbus_out', target: bus.id, targetHandle: 'dbus_in', protocol: 'dbus', label: 'D-Bus' },
          ];
        }
      }
      return {
        ...commitProject(state, { ...state.project, blocks, connections }),
        toastMessage: `Switched active CPU core to ${isPico ? 'PicoRV32' : 'VexRiscv'}`,
      };
    }
    case 'UPSERT_PIN': {
      const idx = state.project.pinConstraints.findIndex((p) => p.id === action.pin.id);
      const pinConstraints =
        idx >= 0
          ? state.project.pinConstraints.map((p, i) => (i === idx ? action.pin : p))
          : [...state.project.pinConstraints, action.pin];
      return commitProject(state, { ...state.project, pinConstraints });
    }
    case 'DELETE_PIN':
      return commitProject(state, {
        ...state.project,
        pinConstraints: state.project.pinConstraints.filter((p) => p.id !== action.id),
      });
    case 'CONFIRM_ALL_PINS': {
      const pinConstraints = state.project.pinConstraints.map((p) =>
        p.pin && p.pin !== 'UNASSIGNED' ? { ...p, verification: 'user-confirmed' as const } : p
      );
      return {
        ...commitProject(state, { ...state.project, pinConstraints }),
        toastMessage: 'Marked mapped pins as User Confirmed',
      };
    }
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        past: state.past.slice(0, -1),
        future: [state.project, ...state.future.slice(0, MAX_HISTORY - 1)],
        project: previous,
        toastMessage: 'Undid last change',
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        ...state,
        past: [...state.past, state.project],
        future: state.future.slice(1),
        project: next,
        toastMessage: 'Redid change',
      };
    }
    case 'UPDATE_PREFS':
      return { ...state, prefs: { ...state.prefs, ...action.patch } };
    case 'RESET_PREFS':
      return { ...state, prefs: { ...DEFAULT_PREFS }, toastMessage: 'Preferences reset to defaults' };
    case 'SET_BUILD_STAGES':
      return {
        ...state,
        buildStages: action.stages,
        isBuildRunning: action.isRunning ?? state.isBuildRunning,
      };
    case 'RESET_BUILD':
      return { ...state, buildStages: createInitialBuildStages(), isBuildRunning: false };
    case 'SET_TOAST':
      return { ...state, toastMessage: action.message };
    case 'APPLY_SYNTHESIS_SNAPSHOT': {
      // Populate explicitly labeled simulated synthesis snapshot on resource summary rows
      const summary = estimateProjectResources(state.project);
      const blocks = state.project.blocks.map((b) => {
        const row = summary.rows.find((r) => r.blockId === b.id);
        if (!row) return b;
        return {
          ...b,
          synthesisResult: {
            lut: Math.round(row.effective.lut * 0.96),
            ff: Math.round(row.effective.ff * 0.98),
            bsram: row.effective.bsram,
            dsp: row.effective.dsp,
            io: row.effective.io,
          },
        };
      });
      return commitProject(state, { ...state.project, blocks });
    }
    default:
      return state;
  }
}

interface SocContextValue {
  state: State;
  dispatch: React.Dispatch<Action>;
  issues: ValidationIssue[];
  errorCount: number;
  warningCount: number;
  memoryRegions: MemoryRegion[];
  resources: ResourceSummary;
  generatedFiles: GeneratedFile[];
  selectedBlock: SocBlockConfig | null;
  canUndo: boolean;
  canRedo: boolean;
  runSimulatedBuild: () => void;
  runSingleStage: (stageId: BuildStageId) => void;
}

const SocContext = createContext<SocContextValue | null>(null);

export function SocProvider({ children }: { children: React.ReactNode }) {
  const initialMode: 'landing' | 'builder' =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1'
      ? 'builder'
      : 'landing';

  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    mode: initialMode,
    activeView: 'canvas' as WorkspaceView,
    project: loadInitialProject(),
    past: [],
    future: [],
    selectedBlockIds: [],
    clipboardBlock: null,
    prefs: loadInitialPrefs(),
    buildStages: createInitialBuildStages(),
    isBuildRunning: false,
    toastMessage: null,
  }));

  // Persist project to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.project));
    } catch {
      // Ignore quota errors
    }
  }, [state.project]);

  // Persist preferences and sync dark mode class on <html>
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs));
    } catch {
      // Ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', state.prefs.theme === 'dark');
    }
  }, [state.prefs]);

  // Auto-dismiss transient toast feedback
  useEffect(() => {
    if (!state.toastMessage) return;
    const t = window.setTimeout(() => dispatch({ type: 'SET_TOAST', message: null }), 2600);
    return () => window.clearTimeout(t);
  }, [state.toastMessage]);

  const issues = useMemo(() => validateProject(state.project), [state.project]);
  const errorCount = useMemo(() => issues.filter((i) => i.severity === 'error').length, [issues]);
  const warningCount = useMemo(() => issues.filter((i) => i.severity === 'warning').length, [issues]);
  const memoryRegions = useMemo(() => buildMemoryRegions(state.project), [state.project]);
  const resources = useMemo(() => estimateProjectResources(state.project), [state.project]);
  const generatedFiles = useMemo(() => generateProjectFiles(state.project), [state.project]);

  const selectedBlock = useMemo(() => {
    if (state.selectedBlockIds.length !== 1) return null;
    return state.project.blocks.find((b) => b.id === state.selectedBlockIds[0]) ?? null;
  }, [state.project.blocks, state.selectedBlockIds]);

  const runSingleStage = useCallback(
    (stageId: BuildStageId) => {
      const outcome = simulateBuildStage(stageId, state.project);
      const next = state.buildStages.map((st) =>
        st.id === stageId ? { ...st, ...outcome } : st
      );
      dispatch({ type: 'SET_BUILD_STAGES', stages: next, isRunning: false });
      if (stageId === 'yosys_synth' && outcome.status !== 'failed') {
        dispatch({ type: 'APPLY_SYNTHESIS_SNAPSHOT' });
      }
    },
    [state.buildStages, state.project]
  );

  const runSimulatedBuild = useCallback(() => {
    const fresh = createInitialBuildStages();
    dispatch({ type: 'SET_BUILD_STAGES', stages: fresh.map((s, i) => (i === 0 ? { ...s, status: 'running' } : s)), isRunning: true });

    let currentStages = [...fresh];
    const ids = fresh.map((s) => s.id);
    let idx = 0;

    const stepNext = () => {
      const stageId = ids[idx];
      const result = simulateBuildStage(stageId, state.project);
      currentStages = currentStages.map((st, i) => {
        if (i === idx) return { ...st, ...result };
        if (result.status === 'failed' && i > idx) {
          return { ...st, status: 'blocked', logs: [`[BLOCKED] Upstream stage "${stageId}" failed.`] };
        }
        return st;
      });

      if (result.status === 'failed' || idx === ids.length - 1) {
        dispatch({ type: 'SET_BUILD_STAGES', stages: currentStages, isRunning: false });
        if (result.status !== 'failed') {
          dispatch({ type: 'APPLY_SYNTHESIS_SNAPSHOT' });
          dispatch({ type: 'SET_TOAST', message: 'Simulated build pipeline finished' });
        } else {
          dispatch({ type: 'SET_TOAST', message: 'Simulated build halted by validation error' });
        }
        return;
      }

      idx += 1;
      const withNextRunning = currentStages.map((st, i) =>
        i === idx ? { ...st, status: 'running' as const } : st
      );
      dispatch({ type: 'SET_BUILD_STAGES', stages: withNextRunning, isRunning: true });
      window.setTimeout(stepNext, 420);
    };

    window.setTimeout(stepNext, 360);
  }, [state.project]);

  const value = useMemo<SocContextValue>(
    () => ({
      state,
      dispatch,
      issues,
      errorCount,
      warningCount,
      memoryRegions,
      resources,
      generatedFiles,
      selectedBlock,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      runSimulatedBuild,
      runSingleStage,
    }),
    [state, issues, errorCount, warningCount, memoryRegions, resources, generatedFiles, selectedBlock, runSimulatedBuild, runSingleStage]
  );

  return <SocContext.Provider value={value}>{children}</SocContext.Provider>;
}

export function useSoc(): SocContextValue {
  const ctx = useContext(SocContext);
  if (!ctx) throw new Error('useSoc must be used within SocProvider');
  return ctx;
}

export type { SignalProtocol };
