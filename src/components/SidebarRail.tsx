import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Cpu,
  Layers,
  Clock,
  MapPin,
  BarChart3,
  FileCode2,
  Play,
  BookOpen,
  Pin,
  PinOff,
} from 'lucide-react';
import { useSoc } from '@/src/store/socStore';
import type { WorkspaceView } from '@/src/domain/types';
import { cn } from '@/src/lib/utils';

export const WORKSPACE_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  group: 'design' | 'output';
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'canvas', label: 'Canvas', group: 'design', icon: LayoutGrid },
  { id: 'riscv', label: 'RISC-V Cores', group: 'design', icon: Cpu },
  { id: 'memory', label: 'Memory Map', group: 'design', icon: Layers },
  { id: 'clocks', label: 'Clocks & Resets', group: 'design', icon: Clock },
  { id: 'pins', label: 'Board & Pins', group: 'design', icon: MapPin },
  { id: 'resources', label: 'Resources', group: 'output', icon: BarChart3 },
  { id: 'code', label: 'Code Output', group: 'output', icon: FileCode2 },
  { id: 'build', label: 'Build Pipeline', group: 'output', icon: Play },
  { id: 'docs', label: 'LiteX Guide', group: 'output', icon: BookOpen },
];

export function SidebarRail() {
  const { state, dispatch, errorCount } = useSoc();
  const pinned = state.prefs.railExpanded;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);

  const expanded = pinned || hovered || focused;

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHovered(true);
  };

  const handleMouseLeave = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = window.setTimeout(() => {
      setHovered(false);
      leaveTimerRef.current = null;
    }, 110);
  };

  const renderGroup = (group: 'design' | 'output', title: string) => (
    <div className="space-y-0.5">
      <div
        className={cn(
          'px-3 overflow-hidden transition-[height,opacity,padding] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]',
          expanded ? 'h-6 pt-1.5 pb-1 opacity-100' : 'h-0 py-0 opacity-0'
        )}
        aria-hidden={!expanded}
      >
        <span className="block whitespace-nowrap text-[10px] font-medium tracking-wide text-muted-foreground/80">
          {title}
        </span>
      </div>
      {WORKSPACE_ITEMS.filter((i) => i.group === group).map((item) => {
        const Icon = item.icon;
        const active = state.activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => dispatch({ type: 'SET_VIEW', view: item.id })}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative flex h-9 w-full items-center rounded-lg px-[10px] transition-colors duration-150 cursor-pointer overflow-hidden',
              active
                ? 'bg-accent text-accent-foreground font-medium'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="h-[17px] w-[17px] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
            <span
              className={cn(
                'ml-3 whitespace-nowrap text-xs transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
                expanded
                  ? 'opacity-100 translate-x-0 delay-40'
                  : 'opacity-0 -translate-x-1.5 pointer-events-none'
              )}
            >
              {item.label}
            </span>
            {item.id === 'build' && errorCount > 0 && (
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full bg-destructive shrink-0 transition-all duration-200',
                  expanded ? 'ml-auto mr-0.5' : 'absolute right-2 top-2'
                )}
                aria-label={`${errorCount} build errors`}
              />
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className={cn(
        'relative hidden sm:block shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] z-30',
        pinned ? 'w-[204px]' : 'w-[53px]'
      )}
    >
      <nav
        aria-label="Workspace navigation"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={(e) => {
          try {
            if ((e.target as HTMLElement).matches(':focus-visible')) {
              setFocused(true);
            }
          } catch {
            // Ignore selector errors in older browsers
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocused(false);
          }
        }}
        data-expanded={expanded ? 'true' : 'false'}
        className={cn(
          'flex h-full flex-col justify-between border-r border-border bg-surface py-2.5 px-2 overflow-hidden transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
          pinned ? 'relative w-full' : 'absolute inset-y-0 left-0',
          !pinned && (expanded ? 'w-[204px] shadow-[8px_0_28px_rgba(0,0,0,0.14)] dark:shadow-[8px_0_28px_rgba(0,0,0,0.45)]' : 'w-[53px]')
        )}
      >
        <div className="space-y-3">
          {renderGroup('design', 'Design')}
          <div className="mx-1.5 h-px bg-border" />
          {renderGroup('output', 'Verify & Build')}
        </div>

        <button
          type="button"
          onClick={() =>
            dispatch({ type: 'UPDATE_PREFS', patch: { railExpanded: !pinned } })
          }
          title={pinned ? 'Unpin sidebar (auto-collapse on leave)' : 'Pin sidebar open'}
          aria-label={pinned ? 'Unpin navigation rail' : 'Pin navigation rail open'}
          aria-pressed={pinned}
          className="flex h-8 w-full items-center rounded-lg px-[10px] text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer overflow-hidden"
        >
          {pinned ? (
            <PinOff className="h-[15px] w-[15px] shrink-0" />
          ) : (
            <Pin className="h-[15px] w-[15px] shrink-0" />
          )}
          <span
            className={cn(
              'ml-3 whitespace-nowrap text-xs transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
              expanded
                ? 'opacity-100 translate-x-0 delay-40'
                : 'opacity-0 -translate-x-1.5 pointer-events-none'
            )}
          >
            {pinned ? 'Unpin rail' : 'Pin open'}
          </span>
        </button>
      </nav>
    </div>
  );
}
