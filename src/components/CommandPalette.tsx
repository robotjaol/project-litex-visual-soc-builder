import React, { useMemo, useState } from 'react';
import { Search, Plus, ArrowRight, Play, LayoutGrid, Moon, Sun } from 'lucide-react';
import { COMPONENT_CATALOG } from '@/src/domain/catalog';
import { useSoc } from '@/src/store/socStore';
import type { WorkspaceView } from '@/src/domain/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/primitives';
import { Input } from './ui/input';

interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon: React.FC<{ className?: string }>;
  run: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, dispatch, runSimulatedBuild } = useSoc();
  const [query, setQuery] = useState('');

  const items = useMemo<CommandItem[]>(() => {
    const views: Array<{ id: WorkspaceView; label: string }> = [
      { id: 'canvas', label: 'Architecture Canvas' },
      { id: 'riscv', label: 'RISC-V Core Comparison' },
      { id: 'memory', label: 'Memory Map & Registers' },
      { id: 'clocks', label: 'Clock Domains & Resets' },
      { id: 'pins', label: 'Board Profile & Pin Planner' },
      { id: 'resources', label: 'Resource Estimation' },
      { id: 'code', label: 'Generated Source Code' },
      { id: 'build', label: 'Simulated Build Pipeline' },
      { id: 'docs', label: 'LiteX Integration Docs' },
    ];

    const list: CommandItem[] = [
      ...views.map((v) => ({
        id: `view-${v.id}`,
        label: `Go to ${v.label}`,
        group: 'Workspaces',
        icon: ArrowRight,
        run: () => dispatch({ type: 'SET_VIEW', view: v.id }),
      })),
      {
        id: 'act-build',
        label: 'Run Simulated Build Pipeline',
        group: 'Actions',
        icon: Play,
        run: () => {
          dispatch({ type: 'SET_VIEW', view: 'build' });
          runSimulatedBuild();
        },
      },
      {
        id: 'act-layout',
        label: 'Auto-Layout Architecture Canvas',
        group: 'Actions',
        icon: LayoutGrid,
        run: () => {
          dispatch({ type: 'SET_VIEW', view: 'canvas' });
          dispatch({ type: 'AUTO_LAYOUT' });
        },
      },
      {
        id: 'act-theme',
        label: `Switch to ${state.prefs.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        group: 'Appearance',
        icon: state.prefs.theme === 'dark' ? Sun : Moon,
        run: () =>
          dispatch({
            type: 'UPDATE_PREFS',
            patch: { theme: state.prefs.theme === 'dark' ? 'light' : 'dark' },
          }),
      },
      ...COMPONENT_CATALOG.map((c) => ({
        id: `add-${c.kind}`,
        label: `Add ${c.name}`,
        group: 'Add Component',
        hint: c.category,
        icon: Plus,
        run: () => {
          dispatch({ type: 'SET_VIEW', view: 'canvas' });
          dispatch({ type: 'ADD_BLOCK', kind: c.kind });
        },
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 16);
    return list.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || (i.hint?.toLowerCase().includes(q) ?? false)
    );
  }, [query, dispatch, runSimulatedBuild, state.prefs.theme]);

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setQuery(''); }}>
      <DialogContent className="max-w-lg p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-border px-3 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, add hardware block, or run action..."
            className="border-0 shadow-none focus-visible:ring-0 px-0 h-8 text-sm bg-transparent"
          />
        </div>
        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching commands found.
            </div>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    onOpenChange(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{item.group}</span>
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
