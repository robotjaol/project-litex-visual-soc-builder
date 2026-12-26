import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Circle,
  Info,
} from 'lucide-react';
import { useSoc } from '@/src/store/socStore';
import type { BuildStageId, BuildStageStatus } from '@/src/domain/types';
import { Button } from './ui/button';
import { cn } from '@/src/lib/utils';

function StageIcon({ status }: { status: BuildStageStatus }) {
  switch (status) {
    case 'passed':
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />;
    case 'failed':
      return <AlertCircle className="h-4 w-4 text-destructive shrink-0" />;
    case 'running':
      return <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />;
    case 'blocked':
      return <AlertCircle className="h-4 w-4 text-muted-foreground shrink-0" />;
    default:
      return <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />;
  }
}

export function BuildPipelineWorkspace() {
  const { state, dispatch, issues, errorCount, warningCount, runSimulatedBuild, runSingleStage } = useSoc();
  const [selectedStageId, setSelectedStageId] = useState<BuildStageId>('litex_config');

  const selectedStage =
    state.buildStages.find((s) => s.id === selectedStageId) ?? state.buildStages[0];

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Simulated FPGA Build Pipeline
            </h1>
            <p className="text-xs text-muted-foreground">
              Conceptual 6-stage toolchain workflow: LiteX → HDL Gen → Yosys → nextpnr-gowin → Apicula → OpenFPGALoader.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              disabled={state.isBuildRunning}
              onClick={() => dispatch({ type: 'RESET_BUILD' })}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <Button size="sm" disabled={state.isBuildRunning} onClick={runSimulatedBuild}>
              {state.isBuildRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {state.isBuildRunning ? 'Simulating...' : 'Run Simulated Build'}
            </Button>
          </div>
        </div>

        {/* Explicit Simulation Notice */}
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface p-3.5 text-xs text-muted-foreground">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
          <p>
            <strong className="text-foreground">Browser Simulation Only:</strong> This interface does not execute real Yosys, nextpnr-gowin, Apicula, LiteX, or OpenFPGALoader binaries. All logs, timing margins, and resource snapshots are deterministic client-side estimates. Download the ZIP package from Code to run the real OSS CAD Suite locally.
          </p>
        </div>

        {/* Pipeline Stage Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {state.buildStages.map((stage, idx) => {
            const selected = stage.id === selectedStage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={cn(
                  'flex flex-col justify-between rounded-lg border p-3.5 text-left transition-colors cursor-pointer min-h-[120px] animate-view-enter',
                  idx < 6 && `stagger-${idx + 1}`,
                  selected
                    ? 'border-primary bg-accent/40 ring-1 ring-primary/20'
                    : 'border-border bg-card hover:border-slate-400 dark:hover:border-slate-600'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Stage {stage.order}
                  </span>
                  <StageIcon status={stage.status} />
                </div>
                <div className="mt-3 space-y-1">
                  <div className="text-xs font-semibold text-foreground leading-snug">{stage.name}</div>
                  <div className="font-mono text-[10px] text-muted-foreground truncate">
                    {stage.toolLabel}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-border/70 flex items-center justify-between text-[10px] font-mono text-muted-foreground capitalize">
                  <span>{stage.status}</span>
                  <span>{stage.durationMs > 0 ? `${stage.durationMs}ms` : '—'}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Stage Inspector + Build Readiness Gate */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-7 rounded-lg border border-border bg-card flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
              <div>
                <h2 className="text-xs font-semibold text-foreground">
                  {selectedStage.order}. {selectedStage.name} ({selectedStage.toolLabel})
                </h2>
                <p className="text-[11px] text-muted-foreground">{selectedStage.description}</p>
              </div>
              <Button
                variant="outline"
                size="xs"
                disabled={state.isBuildRunning}
                onClick={() => runSingleStage(selectedStage.id)}
              >
                Run Stage
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 border-b border-border px-4 py-3 text-[11px]">
              <div>
                <div className="font-semibold text-foreground mb-1">Inputs</div>
                <div className="font-mono text-muted-foreground space-y-0.5">
                  {selectedStage.inputs.map((inp) => (
                    <div key={inp}>{inp}</div>
                  ))}
                </div>
              </div>
              <div>
                <div className="font-semibold text-foreground mb-1">Expected Outputs / Artifacts</div>
                <div className="font-mono text-muted-foreground space-y-0.5">
                  {(selectedStage.artifacts.length > 0 ? selectedStage.artifacts : selectedStage.outputs).map((out) => (
                    <div key={out}>{out}</div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 bg-slate-950 text-slate-200 p-4 font-mono text-[11px] leading-relaxed min-h-[210px] max-h-[320px] overflow-y-auto">
              {selectedStage.logs.length === 0 ? (
                <div className="text-slate-500">
                  No simulated logs yet. Click “Run Simulated Build” or “Run Stage” to inspect deterministic stage output.
                </div>
              ) : (
                selectedStage.logs.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith('[ERROR]')
                        ? 'text-red-400'
                        : line.startsWith('[WARNING]')
                          ? 'text-amber-300'
                          : line.startsWith('[BLOCKED]')
                            ? 'text-slate-400'
                            : 'text-slate-200'
                    }
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Build Readiness Checker */}
          <section className="lg:col-span-5 rounded-lg border border-border bg-card flex flex-col overflow-hidden">
            <div className="border-b border-border bg-surface px-4 py-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-foreground">Build Readiness Checker</h2>
              <span className="font-mono text-[11px] text-muted-foreground">
                {errorCount}E · {warningCount}W
              </span>
            </div>
            <div className="flex-1 divide-y divide-border overflow-y-auto max-h-[360px]">
              {issues.length === 0 ? (
                <div className="p-5 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>All build readiness checks passed.</span>
                </div>
              ) : (
                issues.map((issue) => (
                  <div key={issue.id} className="px-4 py-3 space-y-1">
                    <div className="flex items-start gap-2">
                      {issue.severity === 'error' ? (
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
                      ) : issue.severity === 'warning' ? (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-medium text-foreground">{issue.title}</div>
                        <p className="text-[11px] text-muted-foreground">{issue.detail}</p>
                        {issue.suggestedFix && (
                          <p className="text-[10px] text-primary">{issue.suggestedFix}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
