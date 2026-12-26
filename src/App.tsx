import React, { useEffect, useRef, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { PanelLeft, PanelRight, X } from 'lucide-react';
import { SocProvider, useSoc } from './store/socStore';
import { LandingPage } from './components/LandingPage';
import { BootScreen } from './components/BootScreen';
import { WorkspaceSkeleton } from './components/WorkspaceSkeleton';
import { TopToolbar } from './components/TopToolbar';
import { SidebarRail } from './components/SidebarRail';
import { SidebarExplorer } from './components/SidebarExplorer';
import { SocCanvas } from './components/SocCanvas';
import { PropertyInspector } from './components/PropertyInspector';
import { RiscvWorkspace } from './components/RiscvWorkspace';
import { MemoryMapWorkspace } from './components/MemoryMapWorkspace';
import { ClockResetWorkspace } from './components/ClockResetWorkspace';
import { BoardPinsWorkspace } from './components/BoardPinsWorkspace';
import { ResourcesWorkspace } from './components/ResourcesWorkspace';
import { CodeWorkspace } from './components/CodeWorkspace';
import { BuildPipelineWorkspace } from './components/BuildPipelineWorkspace';
import { DocsWorkspace } from './components/DocsWorkspace';
import { CommandPalette } from './components/CommandPalette';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ProjectModal } from './components/ProjectModal';
import { Button } from './components/ui/button';

function BuilderShell() {
  const { state, dispatch } = useSoc();
  const [showBoot, setShowBoot] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (new URLSearchParams(window.location.search).get('autostart') === '1') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  });
  const [isViewLoading, setIsViewLoading] = useState(false);
  const prevViewRef = useRef(state.activeView);
  const [commandOpen, setCommandOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  // Brief minimalist skeleton transition when switching builder workspaces
  useEffect(() => {
    if (state.mode !== 'builder') {
      prevViewRef.current = state.activeView;
      return;
    }
    if (prevViewRef.current === state.activeView) return;
    prevViewRef.current = state.activeView;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    setIsViewLoading(true);
    const t = window.setTimeout(() => setIsViewLoading(false), 210);
    return () => window.clearTimeout(t);
  }, [state.activeView, state.mode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
        return;
      }

      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: 'UNDO' });
      } else if (
        (e.metaKey || e.ctrlKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        dispatch({ type: 'REDO' });
      } else if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  return (
    <>
      {showBoot && <BootScreen onDone={() => setShowBoot(false)} />}

      {state.mode === 'landing' ? (
        <div className="animate-view-enter">
          <LandingPage onEnterBuilder={() => dispatch({ type: 'SET_MODE', mode: 'builder' })} />
        </div>
      ) : (
        <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground animate-view-enter">
          <TopToolbar
            onOpenCommand={() => setCommandOpen(true)}
            onOpenProject={() => setProjectOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />

          <div className="flex min-h-0 flex-1 overflow-hidden">
            <SidebarRail />

            <main className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
              {isViewLoading && state.activeView !== 'canvas' ? (
                <WorkspaceSkeleton view={state.activeView} />
              ) : (
                <div
                  key={state.activeView}
                  className="flex min-h-0 min-w-0 flex-1 overflow-hidden animate-view-enter"
                >
                  {state.activeView === 'canvas' && (
                    <ReactFlowProvider>
                      {state.prefs.libraryOpen && (
                        <div className="hidden lg:flex h-full animate-panel-left">
                          <SidebarExplorer />
                        </div>
                      )}

                      <div className="lg:hidden absolute right-3 top-3 z-20 flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setMobileLeftOpen(true);
                            setMobileRightOpen(false);
                          }}
                        >
                          <PanelLeft className="h-3.5 w-3.5" />
                          Library
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setMobileRightOpen(true);
                            setMobileLeftOpen(false);
                          }}
                        >
                          <PanelRight className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                      </div>

                      <SocCanvas />

                      {state.prefs.inspectorOpen && (
                        <div className="hidden lg:flex h-full animate-panel-right">
                          <PropertyInspector />
                        </div>
                      )}

                      {mobileLeftOpen && (
                        <div className="lg:hidden fixed inset-0 z-40 flex bg-slate-950/40" onClick={() => setMobileLeftOpen(false)}>
                          <div className="relative h-full bg-card shadow-xl animate-panel-left" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              aria-label="Close library drawer"
                              className="absolute right-2 top-2 z-10 rounded p-1 text-muted-foreground hover:bg-muted"
                              onClick={() => setMobileLeftOpen(false)}
                            >
                              <X className="h-4 w-4" />
                            </button>
                            <SidebarExplorer onAfterSelect={() => setMobileLeftOpen(false)} />
                          </div>
                        </div>
                      )}
                      {mobileRightOpen && (
                        <div className="lg:hidden fixed inset-0 z-40 flex justify-end bg-slate-950/40" onClick={() => setMobileRightOpen(false)}>
                          <div className="relative h-full bg-card shadow-xl animate-panel-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              aria-label="Close inspector drawer"
                              className="absolute right-2 top-2 z-10 rounded p-1 text-muted-foreground hover:bg-muted"
                              onClick={() => setMobileRightOpen(false)}
                            >
                              <X className="h-4 w-4" />
                            </button>
                            <PropertyInspector />
                          </div>
                        </div>
                      )}
                    </ReactFlowProvider>
                  )}

                  {state.activeView === 'riscv' && <RiscvWorkspace />}
                  {state.activeView === 'memory' && <MemoryMapWorkspace />}
                  {state.activeView === 'clocks' && <ClockResetWorkspace />}
                  {state.activeView === 'pins' && <BoardPinsWorkspace />}
                  {state.activeView === 'resources' && <ResourcesWorkspace />}
                  {state.activeView === 'code' && <CodeWorkspace />}
                  {state.activeView === 'build' && <BuildPipelineWorkspace />}
                  {state.activeView === 'docs' && <DocsWorkspace />}
                </div>
              )}
            </main>
          </div>

          {state.toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-4 left-1/2 z-50 rounded-full border border-border bg-foreground px-4 py-1.5 text-xs font-medium text-background shadow-md animate-toast"
            >
              {state.toastMessage}
            </div>
          )}

          <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
          <ShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
          <ProjectModal
            open={projectOpen}
            onOpenChange={setProjectOpen}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <SocProvider>
      <BuilderShell />
    </SocProvider>
  );
}
