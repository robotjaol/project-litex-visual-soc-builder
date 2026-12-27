import React from 'react';
import {
  Undo2,
  Redo2,
  Search,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  PanelLeft,
  PanelRight,
  Download,
} from 'lucide-react';
import { useSoc } from '@/src/store/socStore';
import { WORKSPACE_ITEMS } from './SidebarRail';
import { SettingsPopover } from './SettingsPopover';
import { Button } from './ui/button';
import { cn } from '@/src/lib/utils';

export function TopToolbar({
  onOpenCommand,
  onOpenProject,
  onOpenShortcuts,
}: {
  onOpenCommand: () => void;
  onOpenProject: () => void;
  onOpenShortcuts: () => void;
}) {
  const { state, dispatch, canUndo, canRedo, errorCount, warningCount } = useSoc();
  const activeItem = WORKSPACE_ITEMS.find((i) => i.id === state.activeView);
  const isCanvas = state.activeView === 'canvas';

  return (
    <header className="shrink-0 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="flex h-12 items-center justify-between gap-3 px-3">
        {/* Left Zone: Brand + Project + Library Toggle */}
        <div className="flex items-center gap-1.5 min-w-0">
          {isCanvas && (
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'UPDATE_PREFS', patch: { libraryOpen: !state.prefs.libraryOpen } })
              }
              title={state.prefs.libraryOpen ? 'Hide component library' : 'Show component library'}
              aria-label="Toggle component library"
              aria-pressed={state.prefs.libraryOpen}
              className={cn(
                'hidden lg:flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer shrink-0',
                state.prefs.libraryOpen
                  ? 'text-foreground bg-muted/70'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_MODE', mode: 'landing' })}
            className="inline-flex items-center gap-2 px-1.5 text-sm font-semibold tracking-tight text-foreground hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Return to overview"
          >
            <img
              src="/favicon.svg"
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0 rounded-[5px]"
              aria-hidden="true"
            />
            <span>LiteX Studio</span>
          </button>
          <span className="text-border select-none" aria-hidden="true">/</span>
          <button
            type="button"
            onClick={onOpenProject}
            className="text-xs font-medium text-muted-foreground hover:text-foreground truncate max-w-[140px] sm:max-w-[220px] cursor-pointer"
            title="Open project settings & presets"
          >
            {state.project.name}
          </button>
        </div>

        {/* Center Zone: Quiet Active View Title (desktop) */}
        <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground min-w-0">
          <span className="font-medium text-foreground whitespace-nowrap">
            {activeItem?.label ?? 'Canvas'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px] whitespace-nowrap">GW1NR-9C</span>
        </div>

        {/* Right Zone: Minimal Icon Controls + Settings Popover + Inspector Toggle */}
        <div className="flex items-center gap-1 shrink-0">
          <div className="hidden md:flex items-center">
            <button
              type="button"
              disabled={!canUndo}
              onClick={() => dispatch({ type: 'UNDO' })}
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={() => dispatch({ type: 'REDO' })}
              aria-label="Redo"
              title="Redo (Ctrl+Y)"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCommand}
            aria-label="Open command palette"
            title="Commands (⌘K)"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'build' })}
            className={cn(
              'hidden sm:inline-flex items-center gap-1 rounded-md px-2 h-8 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
              errorCount > 0
                ? 'text-destructive hover:bg-red-50 dark:hover:bg-red-950/40'
                : warningCount > 0
                  ? 'text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                  : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
            )}
            title="View build readiness checks"
          >
            {errorCount > 0 ? (
              <>
                <AlertCircle className="h-3.5 w-3.5" />
                {errorCount}
              </>
            ) : warningCount > 0 ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                {warningCount}
              </>
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
          </button>

          <SettingsPopover
            onOpenProject={onOpenProject}
            onOpenShortcuts={onOpenShortcuts}
          />

          <Button
            variant="default"
            size="xs"
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'code' })}
            className="hidden sm:inline-flex ml-0.5"
            title="Inspect and export generated code"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>

          {isCanvas && (
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'UPDATE_PREFS', patch: { inspectorOpen: !state.prefs.inspectorOpen } })
              }
              title={state.prefs.inspectorOpen ? 'Hide inspector' : 'Show inspector'}
              aria-label="Toggle property inspector"
              aria-pressed={state.prefs.inspectorOpen}
              className={cn(
                'hidden lg:flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer shrink-0 ml-0.5',
                state.prefs.inspectorOpen
                  ? 'text-foreground bg-muted/70'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <PanelRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile icon navigation strip (hidden on sm+) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="flex sm:hidden items-center gap-1 overflow-x-auto border-t border-border px-2 py-1"
      >
        {WORKSPACE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = state.activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => dispatch({ type: 'SET_VIEW', view: item.id })}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer',
                active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {active && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
