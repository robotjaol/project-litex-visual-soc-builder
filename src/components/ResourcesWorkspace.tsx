import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { TANG_NANO_9K_PROFILE } from '@/src/domain/tangNano9k';
import { useSoc } from '@/src/store/socStore';
import { Button } from './ui/button';
import { Input } from './ui/input';

export function ResourcesWorkspace() {
  const { resources, dispatch } = useSoc();

  const metrics = [
    { key: 'lut' as const, label: 'Logic Units (LUT4)', used: resources.totalEffective.lut, cap: resources.capacity.lut, pct: resources.utilizationPct.lut, note: TANG_NANO_9K_PROFILE.capacityNotes.lut },
    { key: 'ff' as const, label: 'Flip-Flops (DFF)', used: resources.totalEffective.ff, cap: resources.capacity.ff, pct: resources.utilizationPct.ff, note: TANG_NANO_9K_PROFILE.capacityNotes.ff },
    { key: 'bsram' as const, label: 'Block SRAM (18 Kb)', used: resources.totalEffective.bsram, cap: resources.capacity.bsram, pct: resources.utilizationPct.bsram, note: TANG_NANO_9K_PROFILE.capacityNotes.bsram },
    { key: 'dsp' as const, label: 'DSP (18×18 MULT)', used: resources.totalEffective.dsp, cap: resources.capacity.dsp, pct: resources.utilizationPct.dsp, note: TANG_NANO_9K_PROFILE.capacityNotes.dsp },
    { key: 'io' as const, label: 'Package I/O Pads', used: resources.totalEffective.io, cap: resources.capacity.io, pct: resources.utilizationPct.io, note: TANG_NANO_9K_PROFILE.capacityNotes.io },
  ];

  const hasAnySynth = resources.rows.some((r) => r.synthesis !== undefined);

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              FPGA Resource Estimation
            </h1>
            <p className="text-xs text-muted-foreground">
              Architectural footprint estimates for {TANG_NANO_9K_PROFILE.fpgaPart}. Distinguishes calculated heuristics, user overrides, and simulated synthesis snapshots.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'build' })}
          >
            Run Simulated Synthesis
          </Button>
        </div>

        {resources.warnings.length > 0 && (
          <div className="space-y-2">
            {resources.warnings.map((w) => (
              <div
                key={w}
                className="flex items-center gap-2 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Summary Gauge Grid */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {metrics.map((m) => (
            <div key={m.key} className="rounded-lg border border-border bg-card p-4 space-y-2.5">
              <div className="text-[11px] font-medium text-muted-foreground">{m.label}</div>
              <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                <span className="text-xl font-semibold text-foreground">{m.used}</span>
                <span className="text-xs text-muted-foreground">/ {m.cap}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={
                    m.pct > 90
                      ? 'h-full bg-destructive transition-all'
                      : m.pct > 75
                        ? 'h-full bg-amber-500 transition-all'
                        : 'h-full bg-primary transition-all'
                  }
                  style={{ width: `${Math.min(100, m.pct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className={m.pct > 90 ? 'text-destructive font-semibold' : 'text-foreground'}>
                  {m.pct}%
                </span>
                <span className="text-muted-foreground">
                  {Math.max(0, m.cap - m.used)} free
                </span>
              </div>
            </div>
          ))}
        </section>

        {/* Detailed Breakdown Table */}
        <section className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="border-b border-border px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-foreground">
              Module-by-Module Utilization Breakdown
            </h2>
            <span className="text-[11px] text-muted-foreground">
              {hasAnySynth
                ? 'Includes simulated post-synthesis snapshot (not real Yosys hardware output)'
                : 'No synthesis snapshot yet — run simulated build pipeline to populate'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Module</th>
                  <th className="px-4 py-2.5 font-medium text-right">Est. LUT</th>
                  <th className="px-4 py-2.5 font-medium text-right">Override LUT</th>
                  <th className="px-4 py-2.5 font-medium text-right">Est. FF</th>
                  <th className="px-4 py-2.5 font-medium text-right">BSRAM</th>
                  <th className="px-4 py-2.5 font-medium text-right">DSP</th>
                  <th className="px-4 py-2.5 font-medium text-right">Sim. Synth LUT</th>
                  <th className="px-4 py-2.5 font-medium">Source / Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono text-[11px] tabular-nums">
                {resources.rows.map((row) => (
                  <tr key={row.blockId} className="hover:bg-surface/60">
                    <td className="px-4 py-2.5 font-sans font-medium text-foreground">
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: 'SELECT_BLOCKS', ids: [row.blockId] });
                          dispatch({ type: 'SET_VIEW', view: 'canvas' });
                        }}
                        className="hover:text-primary hover:underline cursor-pointer"
                      >
                        {row.name}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right text-muted-foreground">{row.estimated.lut}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1 justify-end">
                        <Input
                          type="number"
                          placeholder="—"
                          aria-label={`LUT override for ${row.name}`}
                          className="h-6 w-16 px-1.5 text-right font-mono text-[11px]"
                          value={row.override?.lut ?? ''}
                          onChange={(e) => {
                            const val = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                            dispatch({
                              type: 'UPDATE_BLOCK',
                              id: row.blockId,
                              patch: {
                                resourceOverride: { ...row.override, lut: val },
                              },
                            });
                          }}
                        />
                        {row.isOverridden && (
                          <button
                            type="button"
                            aria-label={`Clear override for ${row.name}`}
                            title="Clear override"
                            onClick={() =>
                              dispatch({
                                type: 'UPDATE_BLOCK',
                                id: row.blockId,
                                patch: { resourceOverride: undefined },
                              })
                            }
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right text-foreground">{row.effective.ff}</td>
                    <td className="px-4 py-2.5 text-right text-foreground">{row.effective.bsram}</td>
                    <td className="px-4 py-2.5 text-right text-foreground">{row.effective.dsp}</td>
                    <td className="px-4 py-2.5 text-right text-primary">
                      {row.synthesis?.lut ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-muted-foreground">
                      {row.isOverridden ? 'User override · ' : 'Calculated · '}
                      {row.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-border bg-surface font-mono text-xs font-semibold tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-sans">Total Active</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{resources.totalEstimated.lut}</td>
                  <td className="px-4 py-2.5 text-right text-foreground">{resources.totalEffective.lut}</td>
                  <td className="px-4 py-2.5 text-right">{resources.totalEffective.ff}</td>
                  <td className="px-4 py-2.5 text-right">{resources.totalEffective.bsram}</td>
                  <td className="px-4 py-2.5 text-right">{resources.totalEffective.dsp}</td>
                  <td className="px-4 py-2.5 text-right text-primary">
                    {hasAnySynth
                      ? resources.rows.reduce((sum, r) => sum + (r.synthesis?.lut ?? 0), 0)
                      : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-sans font-normal text-[11px] text-muted-foreground">
                    Capacity: {resources.capacity.lut} LUT4 · {resources.capacity.bsram} BSRAM
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
