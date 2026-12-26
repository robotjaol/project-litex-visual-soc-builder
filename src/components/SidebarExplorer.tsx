import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Cpu,
  Network,
  HardDrive,
  Terminal,
  Clock,
  RotateCcw,
  Cable,
  Bug,
  Layers,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { CATEGORY_META, COMPONENT_CATALOG } from '@/src/domain/catalog';
import { useSoc } from '@/src/store/socStore';
import type { BlockCategory } from '@/src/domain/types';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/primitives';
import { cn } from '@/src/lib/utils';

const CAT_ICONS: Record<BlockCategory, React.FC<{ className?: string }>> = {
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

export function SidebarExplorer({ onAfterSelect }: { onAfterSelect?: () => void }) {
  const { state, dispatch, issues } = useSoc();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((item) => {
      const catOk = catFilter === 'all' || item.category === catFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q))
      );
    });
  }, [query, catFilter]);

  const groupedExplorer = useMemo(() => {
    const order: BlockCategory[] = ['cpu', 'bus', 'memory', 'peripheral', 'clock', 'reset', 'debug', 'io', 'group'];
    return order
      .map((cat) => ({
        category: cat,
        label: CATEGORY_META[cat].label,
        blocks: state.project.blocks.filter((b) => b.category === cat),
      }))
      .filter((g) => g.blocks.length > 0);
  }, [state.project.blocks]);

  const issueCountsByBlock = useMemo(() => {
    const map = new Map<string, { errors: number; warnings: number }>();
    for (const issue of issues) {
      if (!issue.blockId) continue;
      const entry = map.get(issue.blockId) ?? { errors: 0, warnings: 0 };
      if (issue.severity === 'error') entry.errors += 1;
      if (issue.severity === 'warning') entry.warnings += 1;
      map.set(issue.blockId, entry);
    }
    return map;
  }, [issues]);

  return (
    <aside
      aria-label="Architecture explorer and component library"
      className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-card"
    >
      <Tabs defaultValue="library" className="flex h-full flex-col">
        <div className="border-b border-border p-2.5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="library">Components</TabsTrigger>
            <TabsTrigger value="explorer">
              Hierarchy ({state.project.blocks.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="library" className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-2 border-b border-border p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cores, buses, I/O..."
                aria-label="Search component library"
                className="pl-8"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'cpu', label: 'CPU' },
                { id: 'bus', label: 'Bus' },
                { id: 'memory', label: 'Mem' },
                { id: 'peripheral', label: 'I/O' },
                { id: 'clock', label: 'Clk' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCatFilter(tab.id)}
                  className={cn(
                    'rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0',
                    catFilter === tab.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredCatalog.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                No components match “{query}”.
              </div>
            ) : (
              filteredCatalog.map((item) => {
                const Icon = CAT_ICONS[item.category];
                const meta = CATEGORY_META[item.category];
                return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => {
                        dispatch({ type: 'ADD_BLOCK', kind: item.kind });
                        onAfterSelect?.();
                      }}
                      title={item.description}
                      className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/70 cursor-pointer"
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-surface"
                        style={{ color: meta.accent }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {meta.label}
                        </div>
                      </div>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                );
              })
            )}
          </div>
        </TabsContent>

        <TabsContent value="explorer" className="flex-1 overflow-y-auto p-2 space-y-3">
          {groupedExplorer.map((group) => {
            const Icon = CAT_ICONS[group.category];
            return (
              <div key={group.category} className="space-y-1">
                <div className="flex items-center gap-1.5 px-2 text-[11px] font-semibold text-muted-foreground">
                  <Icon className="h-3 w-3" />
                  <span>{group.label}</span>
                  <span className="font-mono text-[10px] opacity-70">({group.blocks.length})</span>
                </div>
                <div className="space-y-0.5">
                  {group.blocks.map((block) => {
                    const selected = state.selectedBlockIds.includes(block.id);
                    const counts = issueCountsByBlock.get(block.id);
                    return (
                      <button
                        key={block.id}
                        type="button"
                        onClick={() => {
                          dispatch({ type: 'SELECT_BLOCKS', ids: [block.id] });
                          onAfterSelect?.();
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                          selected
                            ? 'bg-accent text-accent-foreground font-medium'
                            : 'text-foreground hover:bg-muted'
                        )}
                      >
                        <span className="truncate">{block.name}</span>
                        <span className="flex items-center gap-1 shrink-0">
                          {counts && counts.errors > 0 && (
                            <AlertCircle className="h-3 w-3 text-destructive" aria-label="Has error" />
                          )}
                          {counts && counts.errors === 0 && counts.warnings > 0 && (
                            <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-label="Has warning" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </TabsContent>
      </Tabs>
    </aside>
  );
}
