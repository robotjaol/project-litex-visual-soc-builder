import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  ChevronDown,
  Sun,
  Moon,
  LayoutGrid,
  PanelLeft,
  Cpu,
  Database,
  Keyboard,
  Download,
  Upload,
  RotateCcw,
  Maximize2,
  AlertTriangle,
  Undo2,
  Check,
} from 'lucide-react';
import { SOC_PRESETS, createTangNano9kVexRiscvPreset } from '@/src/domain/presets';
import { DEFAULT_PREFS, useSoc, type WorkspacePrefs } from '@/src/store/socStore';
import type { SocProject } from '@/src/domain/types';
import { cn, downloadTextFile, sanitizeIdentifier } from '@/src/lib/utils';
import { Switch } from './ui/primitives';
import { Slider } from './ui/slider';
import { Button } from './ui/button';
import { Input, Select } from './ui/input';

const SECTION_STORAGE_KEY = 'litex-visual-soc-builder:v1:settings-sections';

type SectionId = 'interface' | 'canvas' | 'hardware' | 'data';

const DEFAULT_EXPANDED: Record<SectionId, boolean> = {
  interface: true,
  canvas: false,
  hardware: false,
  data: false,
};

function loadExpandedSections(): Record<SectionId, boolean> {
  try {
    const raw = localStorage.getItem(SECTION_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_EXPANDED, ...(JSON.parse(raw) as Partial<Record<SectionId, boolean>>) };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_EXPANDED;
}

const BAUD_OPTIONS = [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];

interface DraftProjectMeta {
  name: string;
  description: string;
  busTopology: SocProject['busTopology'];
  primaryClockMhz: number;
  uartBaudRate: number;
}

function projectToDraft(project: SocProject): DraftProjectMeta {
  return {
    name: project.name,
    description: project.description,
    busTopology: project.busTopology,
    primaryClockMhz: project.primaryClockMhz,
    uartBaudRate: project.uartBaudRate,
  };
}

function prefsEqual(a: WorkspacePrefs, b: WorkspacePrefs): boolean {
  return (
    a.theme === b.theme &&
    a.gridStyle === b.gridStyle &&
    a.gridGap === b.gridGap &&
    a.animateSignals === b.animateSignals &&
    a.showMinimap === b.showMinimap &&
    a.showEdgeLabels === b.showEdgeLabels &&
    a.snapToGrid === b.snapToGrid &&
    a.snapGridSize === b.snapGridSize &&
    a.railExpanded === b.railExpanded &&
    a.libraryOpen === b.libraryOpen &&
    a.inspectorOpen === b.inspectorOpen
  );
}

function draftsEqual(a: DraftProjectMeta, b: DraftProjectMeta): boolean {
  return (
    a.name === b.name &&
    a.description === b.description &&
    a.busTopology === b.busTopology &&
    a.primaryClockMhz === b.primaryClockMhz &&
    a.uartBaudRate === b.uartBaudRate
  );
}

function SectionRow({
  id,
  icon: Icon,
  title,
  summary,
  badge,
  expanded,
  onToggle,
  children,
}: {
  id: SectionId;
  icon: React.FC<{ className?: string }>;
  title: string;
  summary?: string;
  badge?: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-border/80">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={`settings-section-${id}`}
        className="flex w-full items-center justify-between gap-2 px-1 py-2.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-[12.5px] font-medium text-foreground truncate">{title}</span>
          {badge && (
            <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400 shrink-0">
              · {badge}
            </span>
          )}
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {summary && !expanded && (
            <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
              {summary}
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-muted-foreground transition-transform duration-200',
              expanded && 'rotate-180'
            )}
          />
        </span>
      </button>
      {expanded && (
        <div
          id={`settings-section-${id}`}
          className="px-1 pb-3 pt-1 space-y-3 animate-disclosure"
        >
          {children}
        </div>
      )}
    </div>
  );
}

function SettingSwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cn(
            'block text-xs text-foreground cursor-pointer',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {label}
        </label>
        {description && (
          <p className="text-[10.5px] text-muted-foreground leading-snug mt-0.5">{description}</p>
        )}
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

function matches(query: string, terms: string[]): boolean {
  if (!query) return true;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return terms.some((t) => t.toLowerCase().includes(q));
}

export function SettingsPanel({
  variant = 'popover',
  onClose,
  onOpenFullSettings,
  onOpenShortcuts,
}: {
  variant?: 'popover' | 'modal';
  onClose?: () => void;
  onOpenFullSettings?: () => void;
  onOpenShortcuts: () => void;
}) {
  const { state, dispatch } = useSoc();
  const { prefs, project } = state;

  // Snapshot taken on mount so "Restore Previous" reverts changes made during this session
  const baselinePrefsRef = useRef<WorkspacePrefs>(prefs);
  const [expanded, setExpanded] = useState<Record<SectionId, boolean>>(loadExpandedSections);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<DraftProjectMeta>(() => projectToDraft(project));
  const [clockInput, setClockInput] = useState(() => String(project.primaryClockMhz));
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset-prefs' | 'reset-project' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Sync draft when an external project load (preset/import/reset) occurs while not editing
  useEffect(() => {
    setDraft(projectToDraft(project));
    setClockInput(String(project.primaryClockMhz));
  }, [project.id, project.updatedAt]);

  // Persist section open/closed states
  useEffect(() => {
    try {
      localStorage.setItem(SECTION_STORAGE_KEY, JSON.stringify(expanded));
    } catch {
      // Ignore storage errors
    }
  }, [expanded]);

  const savedDraft = useMemo(() => projectToDraft(project), [project]);
  const isDraftDirty = !draftsEqual(draft, savedDraft);
  const isPrefsChanged = !prefsEqual(prefs, baselinePrefsRef.current);
  const isPrefsDefault = prefsEqual(prefs, DEFAULT_PREFS);
  const hasAnySessionChange = isDraftDirty || isPrefsChanged;

  // Validation for staged hardware fields
  const parsedClock = Number(clockInput);
  const clockInvalid = !Number.isFinite(parsedClock) || parsedClock < 12 || parsedClock > 108;
  const nameInvalid = draft.name.trim().length === 0;
  const hasValidationError = clockInvalid || nameInvalid;
  const requiresRpll = !clockInvalid && Math.abs(parsedClock - 27) > 0.05;

  // Search filtering metadata per section
  const visibility = useMemo(() => {
    const quickAppearance = matches(query, [
      'appearance', 'theme', 'light', 'dark', 'mode', 'color', 'grid', 'lines', 'dots', 'canvas grid',
    ]);
    const interfaceItems = {
      rail: matches(query, ['interface', 'navigation rail', 'sidebar', 'railExpanded', 'expand']),
      library: matches(query, ['interface', 'component library', 'left drawer', 'libraryOpen', 'panel']),
      inspector: matches(query, ['interface', 'property inspector', 'right drawer', 'inspectorOpen', 'panel']),
      shortcuts: matches(query, ['interface', 'keyboard', 'shortcuts', 'hotkeys', 'keybindings']),
    };
    const canvasItems = {
      snap: matches(query, ['canvas', 'rendering', 'snap', 'snapToGrid', 'alignment']),
      snapSize: matches(query, ['canvas', 'rendering', 'snap increment', 'snapGridSize', 'step', 'px']),
      gridGap: matches(query, ['canvas', 'rendering', 'grid spacing', 'gridGap', 'gap', 'density', 'px']),
      animate: matches(query, ['canvas', 'rendering', 'signal flow', 'animation', 'animateSignals', 'motion']),
      labels: matches(query, ['canvas', 'rendering', 'net labels', 'edge labels', 'showEdgeLabels', 'protocol']),
      minimap: matches(query, ['canvas', 'rendering', 'minimap', 'overview', 'showMinimap']),
      layout: matches(query, ['canvas', 'rendering', 'auto-layout', 'arrange', 'reset positions']),
    };
    const hardwareItems = {
      name: matches(query, ['hardware', 'advanced', 'project name', 'title', 'name']),
      desc: matches(query, ['hardware', 'advanced', 'description', 'summary', 'notes']),
      bus: matches(query, ['hardware', 'advanced', 'bus topology', 'wishbone', 'axi', 'interconnect', 'busTopology']),
      clock: matches(query, ['hardware', 'advanced', 'system clock', 'frequency', 'mhz', 'rpll', 'primaryClockMhz']),
      uart: matches(query, ['hardware', 'advanced', 'uart', 'baud', 'serial', 'bps', 'uartBaudRate']),
    };
    const dataItems = {
      presets: matches(query, ['data', 'recovery', 'preset', 'vexriscv', 'picorv32', 'template']),
      exportJson: matches(query, ['data', 'recovery', 'export', 'json', 'backup', 'download', 'save file']),
      importJson: matches(query, ['data', 'recovery', 'import', 'json', 'load', 'restore file']),
      resetBuild: matches(query, ['data', 'recovery', 'reset build', 'simulated build', 'pipeline', 'logs']),
      resetPrefs: matches(query, ['data', 'recovery', 'reset preferences', 'defaults', 'settings']),
      resetProj: matches(query, ['data', 'recovery', 'reset project', 'default soc', 'destructive']),
    };
    return {
      quickAppearance,
      interfaceItems,
      interfaceAny: Object.values(interfaceItems).some(Boolean),
      canvasItems,
      canvasAny: Object.values(canvasItems).some(Boolean),
      hardwareItems,
      hardwareAny: Object.values(hardwareItems).some(Boolean),
      dataItems,
      dataAny: Object.values(dataItems).some(Boolean),
    };
  }, [query]);

  const isSearching = query.trim().length > 0;
  const anyResults =
    visibility.quickAppearance ||
    visibility.interfaceAny ||
    visibility.canvasAny ||
    visibility.hardwareAny ||
    visibility.dataAny;

  const visibleSectionIds: SectionId[] = (
    [
      visibility.interfaceAny ? 'interface' : null,
      visibility.canvasAny ? 'canvas' : null,
      visibility.hardwareAny ? 'hardware' : null,
      visibility.dataAny ? 'data' : null,
    ].filter(Boolean) as SectionId[]
  );

  const allExpanded =
    visibleSectionIds.length > 0 && visibleSectionIds.every((id) => expanded[id]);

  const toggleAllSections = () => {
    const nextVal = !allExpanded;
    setExpanded((prev) => ({
      ...prev,
      interface: nextVal,
      canvas: nextVal,
      hardware: nextVal,
      data: nextVal,
    }));
  };

  const toggleSection = (id: SectionId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveDraft = () => {
    if (hasValidationError || !isDraftDirty) return;
    dispatch({
      type: 'UPDATE_PROJECT_META',
      patch: {
        name: draft.name.trim(),
        description: draft.description.trim(),
        busTopology: draft.busTopology,
        primaryClockMhz: Number(parsedClock.toFixed(1)),
        uartBaudRate: draft.uartBaudRate,
      },
    });
    dispatch({ type: 'SET_TOAST', message: 'Saved hardware & project settings' });
  };

  const handleRestorePrevious = () => {
    if (isPrefsChanged) {
      dispatch({ type: 'UPDATE_PREFS', patch: baselinePrefsRef.current });
    }
    if (isDraftDirty) {
      setDraft(savedDraft);
      setClockInput(String(savedDraft.primaryClockMhz));
    }
    setConfirmAction(null);
    dispatch({ type: 'SET_TOAST', message: 'Restored previous settings' });
  };

  const handleCancel = () => {
    if (isDraftDirty) {
      setDraft(savedDraft);
      setClockInput(String(savedDraft.primaryClockMhz));
    }
    setConfirmAction(null);
    onClose?.();
  };

  const handleExportJson = () => {
    const filename = `${sanitizeIdentifier(project.name)}.litex-soc.json`;
    downloadTextFile(filename, JSON.stringify(project, null, 2), 'application/json');
    dispatch({ type: 'SET_TOAST', message: `Exported ${filename}` });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SocProject;
      if (
        !parsed ||
        parsed.schemaVersion !== 1 ||
        !Array.isArray(parsed.blocks) ||
        !Array.isArray(parsed.connections)
      ) {
        setImportError('Expected a LiteX Visual SoC Builder JSON schema (version 1).');
        return;
      }
      dispatch({ type: 'LOAD_PROJECT', project: parsed, pushHistory: true });
      dispatch({ type: 'SET_TOAST', message: `Imported ${parsed.name}` });
      onClose?.();
    } catch {
      setImportError('Could not parse JSON file. Verify its formatting.');
    } finally {
      e.target.value = '';
    }
  };

  const activeInterfaceCount = [prefs.railExpanded, prefs.libraryOpen, prefs.inspectorOpen].filter(Boolean).length;
  const isModal = variant === 'modal';

  return (
    <div className="flex flex-col min-h-0 max-h-full">
      {/* Header */}
      <div className={cn('shrink-0 space-y-2.5', isModal ? 'pb-3' : 'px-3.5 pt-3.5 pb-2.5')}>
        <div className={cn('flex items-start justify-between gap-2', isModal && 'pr-8')}>
          <div className="min-w-0">
            <h2 className={cn('font-semibold tracking-tight text-foreground', isModal ? 'text-base' : 'text-[13.5px]')}>
              Settings
            </h2>
            {isModal && (
              <p className="text-[11.5px] text-muted-foreground mt-0.5">
                Appearance and canvas controls apply live. Hardware settings require Save.
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!isSearching && visibleSectionIds.length > 1 && (
              <button
                type="button"
                onClick={toggleAllSections}
                className="rounded-md px-1.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer whitespace-nowrap"
              >
                {allExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            )}
            {variant === 'popover' && onOpenFullSettings && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onOpenFullSettings();
                }}
                title="Open full settings window"
                aria-label="Open full settings window"
                className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Compact Search Bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search settings, parameters..."
            aria-label="Search settings"
            className="h-8 w-full rounded-lg border border-border bg-muted/60 pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div
        className={cn(
          'flex-1 min-h-0 overflow-y-auto',
          isModal ? 'pr-1 max-h-[58vh]' : 'px-3.5 max-h-[56vh]'
        )}
      >
        {!anyResults ? (
          <div className="py-10 text-center space-y-1">
            <p className="text-xs font-medium text-foreground">No matching settings</p>
            <p className="text-[11px] text-muted-foreground">Try searching for theme, grid, clock, baud, or reset.</p>
          </div>
        ) : (
          <div className="pb-2">
            {/* Pinned Frequently Used Controls (Immediate) */}
            {visibility.quickAppearance && (
              <div className="space-y-2.5 pb-3 pt-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">Appearance</span>
                  <span className="text-[10px] text-muted-foreground/80">Live</span>
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-0.5">
                  <button
                    type="button"
                    aria-pressed={prefs.theme === 'light'}
                    onClick={() => dispatch({ type: 'UPDATE_PREFS', patch: { theme: 'light' } })}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      prefs.theme === 'light'
                        ? 'bg-card text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Sun className="h-3.5 w-3.5" /> Light
                  </button>
                  <button
                    type="button"
                    aria-pressed={prefs.theme === 'dark'}
                    onClick={() => dispatch({ type: 'UPDATE_PREFS', patch: { theme: 'dark' } })}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      prefs.theme === 'dark'
                        ? 'bg-card text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </button>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">Canvas Background</span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-0.5">
                    {(
                      [
                        { id: 'none', label: 'Plain' },
                        { id: 'dots', label: 'Dots' },
                        { id: 'lines', label: 'Lines' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={prefs.gridStyle === g.id}
                        onClick={() => dispatch({ type: 'UPDATE_PREFS', patch: { gridStyle: g.id } })}
                        className={cn(
                          'rounded-md py-1 text-[11px] font-medium transition-colors cursor-pointer',
                          prefs.gridStyle === g.id
                            ? 'bg-card text-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 1. Interface */}
            {visibility.interfaceAny && (
              <SectionRow
                id="interface"
                icon={PanelLeft}
                title="Interface"
                summary={`${activeInterfaceCount}/3 panels`}
                expanded={isSearching || expanded.interface}
                onToggle={() => toggleSection('interface')}
              >
                {visibility.interfaceItems.rail && (
                  <SettingSwitchRow
                    id={`pref-rail-${variant}`}
                    label="Expand navigation rail"
                    description="Show text labels alongside workspace icons"
                    checked={prefs.railExpanded}
                    onCheckedChange={(v) => dispatch({ type: 'UPDATE_PREFS', patch: { railExpanded: v } })}
                  />
                )}
                {visibility.interfaceItems.library && (
                  <SettingSwitchRow
                    id={`pref-library-${variant}`}
                    label="Component library drawer"
                    description="Left panel on the canvas workspace"
                    checked={prefs.libraryOpen}
                    onCheckedChange={(v) => dispatch({ type: 'UPDATE_PREFS', patch: { libraryOpen: v } })}
                  />
                )}
                {visibility.interfaceItems.inspector && (
                  <SettingSwitchRow
                    id={`pref-inspector-${variant}`}
                    label="Property inspector drawer"
                    description="Right panel for block & utilization details"
                    checked={prefs.inspectorOpen}
                    onCheckedChange={(v) => dispatch({ type: 'UPDATE_PREFS', patch: { inspectorOpen: v } })}
                  />
                )}
                {visibility.interfaceItems.shortcuts && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenShortcuts();
                    }}
                    className="flex w-full items-center justify-between rounded-md border border-border/80 bg-surface/60 px-2.5 py-2 text-xs text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Keyboard className="h-3.5 w-3.5 text-muted-foreground" />
                      Keyboard shortcuts
                    </span>
                    <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      ?
                    </kbd>
                  </button>
                )}
              </SectionRow>
            )}

            {/* 2. Canvas & Rendering */}
            {visibility.canvasAny && (
              <SectionRow
                id="canvas"
                icon={LayoutGrid}
                title="Canvas & Rendering"
                summary={`${prefs.snapToGrid ? `${prefs.snapGridSize}px` : 'Free'} · ${prefs.gridGap}px`}
                expanded={isSearching || expanded.canvas}
                onToggle={() => toggleSection('canvas')}
              >
                {visibility.canvasItems.snap && (
                  <SettingSwitchRow
                    id={`pref-snap-${variant}`}
                    label="Snap to grid"
                    description="Align dragged hardware blocks to uniform steps"
                    checked={prefs.snapToGrid}
                    onCheckedChange={(v) => dispatch({ type: 'UPDATE_PREFS', patch: { snapToGrid: v } })}
                  />
                )}
                {visibility.canvasItems.snapSize && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className={cn('text-foreground', !prefs.snapToGrid && 'opacity-50')}>
                        Snap increment
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {prefs.snapGridSize} px
                      </span>
                    </div>
                    <Slider
                      aria-label="Snap increment in pixels"
                      min={4}
                      max={32}
                      step={4}
                      disabled={!prefs.snapToGrid}
                      value={[prefs.snapGridSize]}
                      onValueChange={([v]) =>
                        dispatch({ type: 'UPDATE_PREFS', patch: { snapGridSize: v } })
                      }
                    />
                    {!prefs.snapToGrid && (
                      <p className="text-[10px] text-muted-foreground">
                        Enable Snap to grid to adjust step size.
                      </p>
                    )}
                  </div>
                )}
                {visibility.canvasItems.gridGap && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className={cn('text-foreground', prefs.gridStyle === 'none' && 'opacity-50')}>
                        Grid spacing
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {prefs.gridGap} px
                      </span>
                    </div>
                    <Slider
                      aria-label="Background grid spacing in pixels"
                      min={12}
                      max={48}
                      step={4}
                      disabled={prefs.gridStyle === 'none'}
                      value={[prefs.gridGap]}
                      onValueChange={([v]) =>
                        dispatch({ type: 'UPDATE_PREFS', patch: { gridGap: v } })
                      }
                    />
                    {prefs.gridStyle === 'none' && (
                      <p className="text-[10px] text-muted-foreground">
                        Switch Canvas Grid to Lines or Dots to preview spacing.
                      </p>
                    )}
                  </div>
                )}
                {visibility.canvasItems.animate && (
                  <SettingSwitchRow
                    id={`pref-anim-${variant}`}
                    label="Signal flow animation"
                    description="Animated dashes along bus & clock connections"
                    checked={prefs.animateSignals}
                    onCheckedChange={(v) =>
                      dispatch({ type: 'UPDATE_PREFS', patch: { animateSignals: v } })
                    }
                  />
                )}
                {visibility.canvasItems.labels && (
                  <SettingSwitchRow
                    id={`pref-labels-${variant}`}
                    label="Net labels"
                    description="Display protocol, IRQ, and address tags on edges"
                    checked={prefs.showEdgeLabels}
                    onCheckedChange={(v) =>
                      dispatch({ type: 'UPDATE_PREFS', patch: { showEdgeLabels: v } })
                    }
                  />
                )}
                {visibility.canvasItems.minimap && (
                  <SettingSwitchRow
                    id={`pref-minimap-${variant}`}
                    label="Canvas minimap"
                    description="Compact schematic overview in bottom-right corner"
                    checked={prefs.showMinimap}
                    onCheckedChange={(v) =>
                      dispatch({ type: 'UPDATE_PREFS', patch: { showMinimap: v } })
                    }
                  />
                )}
                {visibility.canvasItems.layout && (
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'AUTO_LAYOUT' })}
                    className="flex w-full items-center gap-2 rounded-md border border-border/80 bg-surface/60 px-2.5 py-2 text-xs text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <LayoutGrid className="h-3.5 w-3.5 text-muted-foreground" />
                    Auto-layout blocks
                  </button>
                )}
              </SectionRow>
            )}

            {/* 3. Hardware & Advanced (Staged -> Requires Save) */}
            {visibility.hardwareAny && (
              <SectionRow
                id="hardware"
                icon={Cpu}
                title="Hardware & Advanced"
                badge={isDraftDirty ? 'Unsaved' : undefined}
                summary={`${project.primaryClockMhz} MHz · ${project.uartBaudRate}`}
                expanded={isSearching || expanded.hardware}
                onToggle={() => toggleSection('hardware')}
              >
                <p className="text-[10.5px] text-muted-foreground leading-snug">
                  These parameters update the SoC model, codegen output, and CRG/UART blocks when you click <strong className="text-foreground font-medium">Save</strong>.
                </p>

                {visibility.hardwareItems.name && (
                  <div className="space-y-1">
                    <label htmlFor={`proj-name-${variant}`} className="text-[11px] font-medium text-foreground">
                      Project name
                    </label>
                    <Input
                      id={`proj-name-${variant}`}
                      value={draft.name}
                      onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                      className="h-8 text-xs"
                    />
                    {nameInvalid && (
                      <p className="text-[10.5px] text-destructive">Project name cannot be empty.</p>
                    )}
                  </div>
                )}

                {visibility.hardwareItems.desc && (
                  <div className="space-y-1">
                    <label htmlFor={`proj-desc-${variant}`} className="text-[11px] font-medium text-foreground">
                      Description
                    </label>
                    <Input
                      id={`proj-desc-${variant}`}
                      value={draft.description}
                      onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                      placeholder="Short architectural summary..."
                      className="h-8 text-xs"
                    />
                  </div>
                )}

                {visibility.hardwareItems.bus && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-medium text-foreground">Bus topology</span>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-0.5">
                      {(
                        [
                          { id: 'wishbone', label: 'Wishbone B4' },
                          { id: 'axi-lite-bridged', label: 'AXI4-Lite Bridge' },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          aria-pressed={draft.busTopology === b.id}
                          onClick={() => setDraft((d) => ({ ...d, busTopology: b.id }))}
                          className={cn(
                            'rounded-md py-1 text-[11px] font-medium transition-colors cursor-pointer',
                            draft.busTopology === b.id
                              ? 'bg-card text-foreground shadow-2xs'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {visibility.hardwareItems.clock && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label htmlFor={`proj-clk-${variant}`} className="text-[11px] font-medium text-foreground">
                        Target system clock
                      </label>
                      <span className="text-[10px] font-mono text-muted-foreground">12–108 MHz</span>
                    </div>
                    <div className="relative">
                      <Input
                        id={`proj-clk-${variant}`}
                        type="number"
                        step="0.5"
                        min={12}
                        max={108}
                        value={clockInput}
                        onChange={(e) => {
                          setClockInput(e.target.value);
                          const n = Number(e.target.value);
                          if (Number.isFinite(n)) {
                            setDraft((d) => ({ ...d, primaryClockMhz: n }));
                          }
                        }}
                        className="h-8 pr-11 text-xs font-mono tabular-nums"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-mono text-muted-foreground">
                        MHz
                      </span>
                    </div>
                    {clockInvalid ? (
                      <p className="text-[10.5px] text-destructive">
                        Enter a clock between 12 and 108 MHz for GW1NR-9C reference modeling.
                      </p>
                    ) : requiresRpll ? (
                      <p className="flex items-start gap-1.5 text-[10.5px] text-amber-700 dark:text-amber-400 leading-snug pt-0.5">
                        <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                        <span>
                          Differs from the 27 MHz oscillator — enables Gowin rPLL divider synthesis in generated <span className="font-mono">soc.py</span>.
                        </span>
                      </p>
                    ) : (
                      <p className="text-[10px] text-muted-foreground">
                        Matches on-board 27 MHz crystal (rPLL bypassed).
                      </p>
                    )}
                  </div>
                )}

                {visibility.hardwareItems.uart && (
                  <div className="space-y-1">
                    <label htmlFor={`proj-baud-${variant}`} className="text-[11px] font-medium text-foreground">
                      UART baud rate
                    </label>
                    <Select
                      id={`proj-baud-${variant}`}
                      value={String(draft.uartBaudRate)}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, uartBaudRate: Number(e.target.value) }))
                      }
                      className="h-8 text-xs font-mono tabular-nums"
                    >
                      {BAUD_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b.toLocaleString()} bps
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </SectionRow>
            )}

            {/* 4. Data & Recovery */}
            {visibility.dataAny && (
              <SectionRow
                id="data"
                icon={Database}
                title="Data & Recovery"
                summary="Presets · JSON"
                expanded={isSearching || expanded.data}
                onToggle={() => toggleSection('data')}
              >
                {visibility.dataItems.presets && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Reference Presets</span>
                    <div className="grid gap-1.5">
                      {SOC_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'LOAD_PROJECT', project: preset.factory(), pushHistory: true });
                            dispatch({ type: 'SET_TOAST', message: `Loaded preset: ${preset.label}` });
                            onClose?.();
                          }}
                          className="rounded-lg border border-border/80 bg-surface/50 px-2.5 py-2 text-left transition-colors hover:border-foreground/30 hover:bg-muted/60 cursor-pointer"
                        >
                          <div className="text-xs font-medium text-foreground">{preset.label}</div>
                          <div className="text-[10.5px] text-muted-foreground leading-snug mt-0.5">
                            {preset.summary}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(visibility.dataItems.exportJson || visibility.dataItems.importJson) && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {visibility.dataItems.exportJson && (
                      <Button variant="outline" size="xs" onClick={handleExportJson} className="justify-center">
                        <Download className="h-3.5 w-3.5" />
                        Export JSON
                      </Button>
                    )}
                    {visibility.dataItems.importJson && (
                      <>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => fileRef.current?.click()}
                          className="justify-center"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Import JSON
                        </Button>
                        <input
                          ref={fileRef}
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={handleImportJson}
                        />
                      </>
                    )}
                  </div>
                )}
                {importError && <p className="text-[10.5px] text-destructive">{importError}</p>}

                {visibility.dataItems.resetBuild && (
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'RESET_BUILD' });
                      dispatch({ type: 'SET_TOAST', message: 'Reset simulated build pipeline' });
                    }}
                    className="flex w-full items-center gap-2 rounded-md border border-border/80 bg-surface/60 px-2.5 py-1.5 text-xs text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                    Reset simulated build logs
                  </button>
                )}

                {/* Destructive Reset Actions with Inline Confirmation */}
                <div className="space-y-1.5 pt-1 border-t border-border/70">
                  {visibility.dataItems.resetPrefs && (
                    confirmAction === 'reset-prefs' ? (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-destructive/40 bg-red-50/60 dark:bg-red-950/30 px-2.5 py-2 text-[11px]">
                        <span className="text-foreground">Reset UI preferences?</span>
                        <span className="flex items-center gap-1 shrink-0">
                          <Button variant="ghost" size="xs" onClick={() => setConfirmAction(null)}>
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            size="xs"
                            onClick={() => {
                              dispatch({ type: 'RESET_PREFS' });
                              setConfirmAction(null);
                            }}
                          >
                            Reset
                          </Button>
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isPrefsDefault}
                        onClick={() => setConfirmAction('reset-prefs')}
                        className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <span>Reset preferences to defaults</span>
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )
                  )}

                  {visibility.dataItems.resetProj && (
                    confirmAction === 'reset-project' ? (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-destructive/40 bg-red-50/60 dark:bg-red-950/30 px-2.5 py-2 text-[11px]">
                        <span className="text-foreground">Replace active SoC?</span>
                        <span className="flex items-center gap-1 shrink-0">
                          <Button variant="ghost" size="xs" onClick={() => setConfirmAction(null)}>
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            size="xs"
                            onClick={() => {
                              dispatch({
                                type: 'LOAD_PROJECT',
                                project: createTangNano9kVexRiscvPreset(),
                                pushHistory: true,
                              });
                              dispatch({ type: 'SET_TOAST', message: 'Reset to default Tang Nano 9K SoC' });
                              setConfirmAction(null);
                              onClose?.();
                            }}
                          >
                            Reset
                          </Button>
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmAction('reset-project')}
                        className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs text-destructive hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      >
                        <span>Reset project to default preset</span>
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )
                  )}
                </div>
              </SectionRow>
            )}
          </div>
        )}
      </div>

      {/* Sticky Configuration Management Footer */}
      <div
        className={cn(
          'shrink-0 border-t border-border bg-surface/60 space-y-2',
          isModal ? 'pt-3 -mx-6 -mb-6 px-6 pb-4 rounded-b-lg' : 'px-3.5 py-2.5 rounded-b-xl'
        )}
      >
        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          <span
            className={cn(
              'truncate',
              isDraftDirty
                ? 'text-amber-700 dark:text-amber-400 font-medium'
                : 'text-muted-foreground'
            )}
          >
            {isDraftDirty
              ? 'Unsaved hardware changes'
              : isPrefsChanged
                ? 'Live changes applied'
                : 'All settings saved locally'}
          </span>
          <button
            type="button"
            disabled={!hasAnySessionChange}
            onClick={handleRestorePrevious}
            className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
          >
            <Undo2 className="h-3 w-3" />
            Restore previous
          </button>
        </div>

        {(isDraftDirty || isModal) && (
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="xs" onClick={handleCancel}>
              {isDraftDirty ? 'Cancel' : 'Close'}
            </Button>
            <Button
              size="xs"
              disabled={!isDraftDirty || hasValidationError}
              onClick={handleSaveDraft}
            >
              <Check className="h-3 w-3" />
              Save Changes
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
