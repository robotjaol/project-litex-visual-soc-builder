import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { computeRpllApprox } from '@/src/domain/tangNano9k';
import { useSoc } from '@/src/store/socStore';
import { Input, Label } from './ui/input';
import { Switch } from './ui/primitives';

export function ClockResetWorkspace() {
  const { state, dispatch } = useSoc();
  const crg = state.project.blocks.find((b) => b.kind === 'clock_gen');
  const rst = state.project.blocks.find((b) => b.kind === 'reset_ctrl');

  const inputMhz = Number(crg?.params.inputMhz ?? 27);
  const outputMhz = Number(crg?.params.outputMhz ?? 27);
  const usePll = Boolean(crg?.params.usePll ?? false);
  const pll = computeRpllApprox(inputMhz, outputMhz);

  const domainGroups = new Map<string, string[]>();
  state.project.blocks.forEach((b) => {
    if (!b.clockDomain) return;
    const list = domainGroups.get(b.clockDomain) ?? [];
    list.push(b.name);
    domainGroups.set(b.clockDomain, list);
  });
  const hasCdc = domainGroups.size > 1;

  const updateCrg = (patch: Record<string, string | number | boolean>) => {
    if (!crg) return;
    dispatch({ type: 'UPDATE_BLOCK_PARAMS', id: crg.id, params: patch });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="border-b border-border pb-4 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Clock Domains & Reset Network
          </h1>
          <p className="text-xs text-muted-foreground">
            Inspect Gowin GW1NR-9C clock synthesis, rPLL divider approximations, reset synchronization, and clock-domain crossings (CDC).
          </p>
        </div>

        {/* Interactive Clock Tree Diagram */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-foreground">Clock Distribution Tree</h2>
            <span className="text-xs font-mono text-muted-foreground">
              {usePll ? `rPLL Active (${pll.actualMhz} MHz actual)` : 'Direct 27 MHz oscillator'}
            </span>
          </div>

          <div className="rounded-lg border border-[#2b3342] bg-[#0f1217] p-4 overflow-x-auto">
            <svg viewBox="0 0 840 220" className="w-full min-w-[660px] h-auto" role="img" aria-label="Clock domain and reset distribution diagram">
              {/* Edges */}
              <path d="M 188 72 H 238" stroke="#f5b056" strokeWidth="1.9" className="signal-edge-animated" fill="none" />
              <path d="M 434 72 H 492" stroke="#f5b056" strokeWidth="1.9" className="signal-edge-animated" fill="none" />
              <path d="M 434 92 H 464 V 162 H 492" stroke="#f5b056" strokeWidth="1.5" strokeOpacity="0.82" strokeDasharray="5 4" fill="none" />
              <path d="M 188 162 H 238" stroke="#f07178" strokeWidth="1.75" fill="none" />
              <path d="M 434 162 H 458 V 105 H 492" stroke="#f07178" strokeWidth="1.5" strokeOpacity="0.85" strokeDasharray="4 4" fill="none" />

              {/* XTAL */}
              <g transform="translate(16, 40)">
                <rect width="172" height="64" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                <text x="14" y="27" fill="#f8fafc" className="text-[11px] font-semibold">XTAL Oscillator</text>
                <text x="14" y="47" fill="#b4becd" className="font-mono text-[9.5px]">clk27 · {inputMhz} MHz (P52*)</text>
              </g>

              {/* rPLL */}
              <g transform="translate(238, 32)">
                <rect width="196" height="80" rx="8" fill="#1c212b" stroke={usePll ? '#60a5fa' : '#364050'} strokeWidth="1.25" />
                <text x="14" y="26" fill="#f8fafc" className="text-[11px] font-semibold">
                  {usePll ? 'Gowin rPLL (GW1NPLL)' : 'Clock Buffer (Bypass)'}
                </text>
                <text x="14" y="46" fill="#e2e8f0" className="font-mono text-[10px]">
                  sys_clk: {usePll ? `${pll.actualMhz} MHz` : `${inputMhz} MHz`}
                </text>
                <text x="14" y="64" fill="#b4becd" className="font-mono text-[9px]">
                  {usePll ? `IDIV=${pll.idiv} FBDIV=${pll.fbdiv} VCO=${pll.vcoMhz}` : 'Direct pass-through'}
                </text>
              </g>

              {/* Button Reset */}
              <g transform="translate(16, 130)">
                <rect width="172" height="64" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                <text x="14" y="27" fill="#f8fafc" className="text-[11px] font-semibold">External Reset</text>
                <text x="14" y="47" fill="#b4becd" className="font-mono text-[9.5px]">rst_n · S1 (Pin 4*)</text>
              </g>

              {/* Sync Reset */}
              <g transform="translate(238, 130)">
                <rect width="196" height="64" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                <text x="14" y="27" fill="#f8fafc" className="text-[11px] font-semibold">AsyncResetSynchronizer</text>
                <text x="14" y="47" fill="#b4becd" className="font-mono text-[9.5px]">
                  {String(rst?.params.syncStages ?? 2)}-FF sync · {String(rst?.params.porCycles ?? 256)} POR cyc
                </text>
              </g>

              {/* Primary sys domain consumers */}
              <g transform="translate(492, 28)">
                <rect width="332" height="88" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                <text x="14" y="27" fill="#f8fafc" className="text-[11px] font-semibold">
                  Domain: sys ({usePll ? pll.actualMhz : inputMhz} MHz)
                </text>
                <text x="14" y="49" fill="#cbd5e1" className="font-mono text-[9.5px]">
                  {(() => {
                    const mods = domainGroups.get('sys') ?? [];
                    if (mods.length === 0) return 'No blocks assigned';
                    const preview = mods.slice(0, 2).join(', ');
                    return mods.length > 2 ? `${preview}, +${mods.length - 2} more` : preview;
                  })()}
                </text>
                <text x="14" y="69" fill="#b4becd" className="font-mono text-[9.5px]">
                  {(domainGroups.get('sys') ?? []).length} synchronous module(s) · sys_rst
                </text>
              </g>

              {/* Secondary domain indicator */}
              <g transform="translate(492, 134)">
                <rect width="332" height="60" rx="8" fill="#171b24" stroke="#333c4d" strokeWidth="1.15" strokeDasharray={hasCdc ? undefined : '4 4'} />
                <text x="14" y="26" fill="#e2e8f0" className="text-[11px] font-semibold">
                  Secondary Domains ({hasCdc ? domainGroups.size - 1 : 0})
                </text>
                <text x="14" y="44" fill="#a8b3c5" className="font-mono text-[9.5px]">
                  {hasCdc
                    ? Array.from(domainGroups.entries())
                        .filter(([k]) => k !== 'sys')
                        .map(([k, v]) => `${k}: ${v.length} mod(s)`)
                        .join(' · ')
                    : 'All modules share single sys domain (no CDC)'}
                </text>
              </g>
            </svg>
          </div>
        </section>

        {/* Controls & CDC panel */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-6 rounded-lg border border-border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">CRG & rPLL Configuration</h2>
            {!crg ? (
              <p className="text-xs text-muted-foreground">No CRG / Clock Gen block exists in this project.</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="crg-pll">Enable Gowin rPLL</Label>
                    <p className="text-[11px] text-muted-foreground">Required when target sys_clk differs from 27 MHz</p>
                  </div>
                  <Switch
                    id="crg-pll"
                    checked={usePll}
                    onCheckedChange={(checked) => updateCrg({ usePll: checked })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="crg-in">Input Clock (MHz)</Label>
                    <Input id="crg-in" type="number" value={inputMhz} disabled className="font-mono" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="crg-out">Target sys_clk (MHz)</Label>
                    <Input
                      id="crg-out"
                      type="number"
                      step={0.5}
                      min={3.5}
                      max={100}
                      value={outputMhz}
                      onChange={(e) => updateCrg({ outputMhz: Math.max(3.5, Math.min(100, Number(e.target.value) || 27)) })}
                      className="font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[27, 40.5, 48, 54, 67.5].map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => updateCrg({ outputMhz: freq, usePll: freq !== 27 })}
                      className="rounded border border-border bg-surface px-2.5 py-1 font-mono text-[11px] text-foreground hover:border-primary cursor-pointer"
                    >
                      {freq} MHz
                    </button>
                  ))}
                </div>

                <div className="rounded-md border border-border bg-surface p-3 font-mono text-[11px] space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Closest rPLL Actual</span>
                    <span className="text-foreground font-semibold">{pll.actualMhz} MHz (err {pll.errorPct}%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Approximated Dividers</span>
                    <span>IDIV={pll.idiv}, FBDIV={pll.fbdiv}, ODIV={pll.odiv}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated VCO</span>
                    <span>{pll.vcoMhz} MHz {pll.withinSpec ? '(within 400–1200)' : '(check spec)'}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="lg:col-span-6 rounded-lg border border-border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Clock-Domain Crossing (CDC) Check</h2>
            {hasCdc ? (
              <div className="flex items-start gap-2.5 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">Multiple clock domains active</div>
                  <p>
                    Blocks are assigned across {Array.from(domainGroups.keys()).join(', ')}. Ensure dual-clock FIFOs
                    or 2-FF synchronizers protect signals crossing between domains.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">Single synchronous clock domain</div>
                  <p>
                    All clocked SoC modules share <span className="font-mono">sys</span>. No asynchronous CDC bridges are required.
                  </p>
                </div>
              </div>
            )}

            <div className="divide-y divide-border rounded-md border border-border text-xs">
              {Array.from(domainGroups.entries()).map(([domain, names]) => (
                <div key={domain} className="px-3 py-2 flex items-center justify-between gap-4">
                  <span className="font-mono font-semibold text-foreground">{domain}</span>
                  <span className="text-muted-foreground text-right truncate">{names.join(', ')}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
