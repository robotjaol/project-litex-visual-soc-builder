import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Plus, Trash2 } from 'lucide-react';
import { TANG_NANO_9K_PIN_REFS, TANG_NANO_9K_PROFILE, findPinRef } from '@/src/domain/tangNano9k';
import { useSoc } from '@/src/store/socStore';
import type { PinConstraint } from '@/src/domain/types';
import { Button } from './ui/button';
import { Input, Select } from './ui/input';
import { cn } from '@/src/lib/utils';

export function BoardPinsWorkspace() {
  const { state, dispatch } = useSoc();
  const [filterRef, setFilterRef] = useState<string>('all');

  const duplicatePins = useMemo(() => {
    const counts = new Map<string, number>();
    for (const pc of state.project.pinConstraints) {
      if (!pc.pin || pc.pin === 'UNASSIGNED') continue;
      counts.set(pc.pin, (counts.get(pc.pin) ?? 0) + 1);
    }
    return new Set(Array.from(counts.entries()).filter(([, c]) => c > 1).map(([p]) => p));
  }, [state.project.pinConstraints]);

  const filteredRefs = useMemo(() => {
    if (filterRef === 'all') return TANG_NANO_9K_PIN_REFS;
    return TANG_NANO_9K_PIN_REFS.filter((r) => r.category === filterRef);
  }, [filterRef]);

  const mappedPinMap = useMemo(() => {
    const m = new Map<string, PinConstraint>();
    state.project.pinConstraints.forEach((p) => {
      if (p.pin && p.pin !== 'UNASSIGNED') m.set(p.pin, p);
    });
    return m;
  }, [state.project.pinConstraints]);

  const addCustomPin = () => {
    const idx = state.project.pinConstraints.length + 1;
    dispatch({
      type: 'UPSERT_PIN',
      pin: {
        id: `pin_custom_${Date.now().toString(36)}`,
        signalName: `user_io_${idx}`,
        blockId: state.project.blocks.find((b) => b.kind === 'gpio')?.id ?? 'io_pads',
        pin: 'UNASSIGNED',
        ioStandard: 'LVCMOS33',
        bank: 2,
        direction: 'OUT',
        pullMode: 'NONE',
        verification: 'unverified',
        notes: 'Custom external signal — confirm pin number against schematic.',
      },
    });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Tang Nano 9K Board Profile & Pin Constraints
            </h1>
            <p className="text-xs text-muted-foreground">
              {TANG_NANO_9K_PROFILE.fpgaPart} ({TANG_NANO_9K_PROFILE.package}) · Outputs directly to <span className="font-mono">tangnano9k.cst</span> and <span className="font-mono">platform_tangnano9k.py</span>.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => dispatch({ type: 'CONFIRM_ALL_PINS' })}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm Mapped Pins
            </Button>
            <Button size="sm" onClick={addCustomPin}>
              <Plus className="h-3.5 w-3.5" />
              Add Signal
            </Button>
          </div>
        </div>

        {/* Explicit Reference Data Notice */}
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface p-3.5 text-xs text-muted-foreground">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
          <p>{TANG_NANO_9K_PROFILE.dataSourceNotice}</p>
        </div>

        {/* Pin Assignment Table */}
        <section className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="border-b border-border px-4 py-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-foreground">
              Active Signal Constraints ({state.project.pinConstraints.length})
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
              {duplicatePins.size > 0 ? `${duplicatePins.size} conflict(s)` : '0 pin conflicts'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Signal Name</th>
                  <th className="px-3 py-2.5 font-medium">QFN88 Pin</th>
                  <th className="px-3 py-2.5 font-medium">Dir</th>
                  <th className="px-3 py-2.5 font-medium">I/O Standard</th>
                  <th className="px-3 py-2.5 font-medium">Pull</th>
                  <th className="px-3 py-2.5 font-medium">Verification</th>
                  <th className="px-3 py-2.5 font-medium text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.project.pinConstraints.map((pc) => {
                  const isConflict = duplicatePins.has(pc.pin);
                  const isUnassigned = !pc.pin || pc.pin === 'UNASSIGNED';
                  const ref = findPinRef(pc.pin);
                  return (
                    <tr key={pc.id} className={isConflict ? 'bg-red-50/50 dark:bg-red-950/20' : undefined}>
                      <td className="px-3 py-2">
                        <Input
                          className="h-7 w-32 font-mono text-[11px]"
                          value={pc.signalName}
                          onChange={(e) =>
                            dispatch({ type: 'UPSERT_PIN', pin: { ...pc, signalName: e.target.value } })
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <Input
                            className={cn(
                              'h-7 w-24 font-mono text-[11px] tabular-nums',
                              (isConflict || isUnassigned) && 'border-destructive'
                            )}
                            value={pc.pin}
                            onChange={(e) => {
                              const nextRef = findPinRef(e.target.value);
                              dispatch({
                                type: 'UPSERT_PIN',
                                pin: {
                                  ...pc,
                                  pin: e.target.value.trim(),
                                  bank: nextRef?.bank ?? pc.bank,
                                  ioStandard: nextRef?.ioStandard ?? pc.ioStandard,
                                  boardFunction: nextRef?.label ?? pc.boardFunction,
                                },
                              });
                            }}
                          />
                          {isConflict && (
                            <AlertCircle className="h-3.5 w-3.5 text-destructive shrink-0" aria-label="Pin conflict" />
                          )}
                        </div>
                        {ref && (
                          <div className="mt-0.5 text-[10px] text-muted-foreground">
                            Bank {ref.bank} · {ref.label}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          className="h-7 w-20 font-mono text-[11px]"
                          value={pc.direction}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPSERT_PIN',
                              pin: { ...pc, direction: e.target.value as 'IN' | 'OUT' | 'INOUT' },
                            })
                          }
                        >
                          <option value="IN">IN</option>
                          <option value="OUT">OUT</option>
                          <option value="INOUT">INOUT</option>
                        </Select>
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          className="h-7 w-28 font-mono text-[11px]"
                          value={pc.ioStandard}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPSERT_PIN',
                              pin: { ...pc, ioStandard: e.target.value as 'LVCMOS33' | 'LVCMOS18' | 'LVDS25' },
                            })
                          }
                        >
                          <option value="LVCMOS33">LVCMOS33</option>
                          <option value="LVCMOS18">LVCMOS18</option>
                          <option value="LVDS25">LVDS25</option>
                        </Select>
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          className="h-7 w-20 font-mono text-[11px]"
                          value={pc.pullMode}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPSERT_PIN',
                              pin: { ...pc, pullMode: e.target.value as 'NONE' | 'UP' | 'DOWN' },
                            })
                          }
                        >
                          <option value="NONE">NONE</option>
                          <option value="UP">UP</option>
                          <option value="DOWN">DOWN</option>
                        </Select>
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          className="h-7 w-32 text-[11px]"
                          value={pc.verification}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPSERT_PIN',
                              pin: {
                                ...pc,
                                verification: e.target.value as 'reference' | 'user-confirmed' | 'unverified',
                              },
                            })
                          }
                        >
                          <option value="reference">Reference</option>
                          <option value="user-confirmed">User Confirmed</option>
                          <option value="unverified">Unverified</option>
                        </Select>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove constraint ${pc.signalName}`}
                          onClick={() => dispatch({ type: 'DELETE_PIN', id: pc.id })}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Collapsible Reference Bank & Pin Catalog */}
        <details className="group rounded-lg border border-border bg-card overflow-hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold text-foreground hover:bg-surface/70 transition-colors">
            <span>Tang Nano 9K Reference Pin Map &amp; I/O Banks ({TANG_NANO_9K_PIN_REFS.length} pins)</span>
            <span className="text-[11px] font-normal text-muted-foreground group-open:hidden">Expand</span>
            <span className="hidden text-[11px] font-normal text-muted-foreground group-open:inline">Collapse</span>
          </summary>
          <div className="border-t border-border p-4 grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-4 space-y-3">
              <h2 className="text-xs font-semibold text-foreground">I/O Banks (Reference)</h2>
              <div className="divide-y divide-border text-xs">
                {TANG_NANO_9K_PROFILE.banks.map((b) => (
                  <div key={b.bank} className="py-2.5 space-y-0.5">
                    <div className="flex justify-between font-mono">
                      <span className="font-semibold text-foreground">Bank {b.bank}</span>
                      <span className="text-primary">{b.voltage}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{b.notes}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-foreground">Reference Pin Directory</h2>
                <div className="flex flex-wrap gap-1">
                  {['all', 'clock', 'uart', 'led', 'button', 'flash', 'header'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterRef(cat)}
                      className={cn(
                        'rounded px-2 py-0.5 text-[10px] font-medium capitalize cursor-pointer',
                        filterRef === cat
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-3 max-h-64 overflow-y-auto pr-1">
                {filteredRefs.map((ref) => {
                  const usedBy = mappedPinMap.get(ref.pin);
                  return (
                    <div
                      key={ref.pin}
                      className={cn(
                        'rounded border p-2 text-[11px]',
                        usedBy
                          ? 'border-primary/50 bg-accent/40'
                          : 'border-border bg-surface'
                      )}
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-semibold text-foreground">Pin {ref.pin}</span>
                        <span className="text-[10px] text-muted-foreground">B{ref.bank} · {ref.ioStandard}</span>
                      </div>
                      <div className="mt-0.5 text-muted-foreground truncate">{ref.label}</div>
                      {usedBy && (
                        <div className="mt-1 font-mono text-[10px] text-primary font-medium truncate">
                          → {usedBy.signalName}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </details>
      </div>
    </div>
  );
}
