import React, { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { compareRiscvCores } from '@/src/domain/resources';
import { TANG_NANO_9K_PROFILE } from '@/src/domain/tangNano9k';
import { useSoc } from '@/src/store/socStore';
import { Button } from './ui/button';
import { Label, Select } from './ui/input';
import { Switch } from './ui/primitives';
import { cn } from '@/src/lib/utils';

export function RiscvWorkspace() {
  const { state, dispatch } = useSoc();
  const activeCpu = state.project.blocks.find((b) => b.category === 'cpu');

  const [variant, setVariant] = useState<'minimal' | 'standard' | 'full'>(
    (activeCpu?.params.variant as 'minimal' | 'standard' | 'full') ?? 'minimal'
  );
  const [mulDiv, setMulDiv] = useState<boolean>(Boolean(activeCpu?.params.mulDiv ?? false));
  const [compressed, setCompressed] = useState<boolean>(Boolean(activeCpu?.params.compressed ?? false));
  const [debugSupport, setDebugSupport] = useState<boolean>(Boolean(activeCpu?.params.debugSupport ?? false));
  const [icacheBytes, setIcacheBytes] = useState<number>(Number(activeCpu?.params.icacheBytes ?? 0));
  const [dcacheBytes, setDcacheBytes] = useState<number>(Number(activeCpu?.params.dcacheBytes ?? 0));

  const comparison = compareRiscvCores({
    variant,
    mulDiv,
    compressed,
    debugSupport,
    icacheBytes,
    dcacheBytes,
  });

  const isaString = `RV32I${mulDiv ? 'M' : ''}${compressed ? 'C' : ''}`;
  const cap = TANG_NANO_9K_PROFILE.capacity;

  const applyCore = (targetKind: 'vexriscv' | 'picorv32') => {
    dispatch({
      type: 'SWITCH_CPU_CORE',
      targetKind,
      params: {
        variant,
        mulDiv,
        compressed,
        debugSupport,
        icacheBytes,
        dcacheBytes,
        isaExtensions: isaString,
      },
    });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              RISC-V Core Configuration & Comparison
            </h1>
            <p className="text-xs text-muted-foreground">
              Evaluate PicoRV32 and VexRiscv architectures side-by-side against the GW1NR-9C resource budget ({cap.lut} LUT4 · {cap.ff} FF · {cap.bsram} BSRAM · {cap.dsp} DSP).
            </p>
          </div>
          <div className="text-xs text-muted-foreground whitespace-nowrap">
            Active core:{' '}
            <span className="font-mono font-semibold text-foreground">
              {activeCpu ? `${activeCpu.name} (${String(activeCpu.params.isaExtensions ?? 'RV32I')})` : 'None'}
            </span>
          </div>
        </div>

        {/* Parameter controls */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-4 rounded-lg border border-border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Shared Evaluation Profile</h2>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="rv-variant">Core Variant</Label>
                <Select
                  id="rv-variant"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value as 'minimal' | 'standard' | 'full')}
                >
                  <option value="minimal">minimal (area optimized)</option>
                  <option value="standard">standard (balanced)</option>
                  <option value="full">full (performance / high LUT)</option>
                </Select>
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <Label htmlFor="rv-m">M Extension (MUL/DIV)</Label>
                  <p className="text-[11px] text-muted-foreground">Hardware multiply/divide using DSP slices</p>
                </div>
                <Switch id="rv-m" checked={mulDiv} onCheckedChange={setMulDiv} />
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <Label htmlFor="rv-c">C Extension (Compressed 16-bit)</Label>
                  <p className="text-[11px] text-muted-foreground">Smaller firmware footprint in Boot ROM/SRAM</p>
                </div>
                <Switch id="rv-c" checked={compressed} onCheckedChange={setCompressed} />
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <Label htmlFor="rv-dbg">Hardware Debug Support</Label>
                  <p className="text-[11px] text-muted-foreground">JTAG halt/inspect plugin (VexRiscv)</p>
                </div>
                <Switch id="rv-dbg" checked={debugSupport} onCheckedChange={setDebugSupport} />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <Label htmlFor="rv-icache">I-Cache (Bytes)</Label>
                  <Select
                    id="rv-icache"
                    value={String(icacheBytes)}
                    onChange={(e) => setIcacheBytes(Number(e.target.value))}
                  >
                    <option value="0">0 (Disabled)</option>
                    <option value="2048">2 KB</option>
                    <option value="4096">4 KB</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="rv-dcache">D-Cache (Bytes)</Label>
                  <Select
                    id="rv-dcache"
                    value={String(dcacheBytes)}
                    onChange={(e) => setDcacheBytes(Number(e.target.value))}
                  >
                    <option value="0">0 (Disabled)</option>
                    <option value="2048">2 KB</option>
                    <option value="4096">4 KB</option>
                  </Select>
                </div>
              </div>

              <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-mono flex items-center justify-between">
                <span className="text-muted-foreground">Target ISA</span>
                <span className="font-semibold text-foreground">{isaString}</span>
              </div>
            </div>
          </section>

          {/* Side-by-side comparison cards */}
          <div className="lg:col-span-8 grid gap-4 md:grid-cols-2">
            {(
              [
                {
                  kind: 'vexriscv' as const,
                  title: 'VexRiscv',
                  subtitle: 'SpinalHDL · 32-bit Pipelined',
                  usage: comparison.vexriscv,
                  bus: 'Separate I-Bus & D-Bus (Wishbone)',
                  perf: 'Higher IPC (~0.7–1.2 DMIPS/MHz)',
                  compat: 'LiteX default; full peripheral & JTAG support',
                  strengths: ['Native LiteX ecosystem integration', 'Optional I/D caches & JTAG debug', 'Scales from minimal to Linux-capable'],
                },
                {
                  kind: 'picorv32' as const,
                  title: 'PicoRV32',
                  subtitle: 'Verilog · 32-bit Multi-Cycle',
                  usage: comparison.picorv32,
                  bus: 'Single Unified Wishbone Master',
                  perf: 'Compact area (multi-cycle instructions)',
                  compat: 'Standard Wishbone/CSR peripherals; no native caches',
                  strengths: ['Lowest baseline LUT4 count on GW1NR-9C', 'Simple single-bus interconnect wiring', 'High Fmax closure margin'],
                },
              ]
            ).map((core) => {
              const isActive = activeCpu?.kind === core.kind;
              const lutPct = Number(((core.usage.lut / cap.lut) * 100).toFixed(1));
              const ffPct = Number(((core.usage.ff / cap.ff) * 100).toFixed(1));
              return (
                <section
                  key={core.kind}
                  className={cn(
                    'flex flex-col justify-between rounded-lg border bg-card p-5 space-y-5',
                    isActive ? 'border-primary ring-1 ring-primary/20' : 'border-border'
                  )}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">{core.title}</h3>
                        <p className="text-xs text-muted-foreground">{core.subtitle}</p>
                      </div>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                          <Check className="h-3.5 w-3.5" /> Active
                        </span>
                      )}
                    </div>

                    {/* Estimated Resource Bars */}
                    <div className="space-y-2.5 rounded-md border border-border bg-surface p-3">
                      <div className="text-[10px] font-medium text-muted-foreground">
                        Core-only Estimate (excluding bus/memories)
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-mono tabular-nums">
                          <span>LUT4</span>
                          <span>{core.usage.lut} ({lutPct}%)</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-primary" style={{ width: `${Math.min(100, lutPct)}%` }} />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-mono tabular-nums">
                          <span>Flip-Flops</span>
                          <span>{core.usage.ff} ({ffPct}%)</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-slate-600 dark:bg-slate-400" style={{ width: `${Math.min(100, ffPct)}%` }} />
                        </div>
                      </div>
                      <div className="flex justify-between pt-1 text-[11px] font-mono tabular-nums text-muted-foreground">
                        <span>BSRAM: {core.usage.bsram}</span>
                        <span>DSP: {core.usage.dsp}</span>
                      </div>
                    </div>

                    <div className="divide-y divide-border text-xs">
                      <div className="flex justify-between py-2 gap-3">
                        <span className="text-muted-foreground">Bus</span>
                        <span className="text-right text-foreground font-medium">{core.bus}</span>
                      </div>
                      <div className="flex justify-between py-2 gap-3">
                        <span className="text-muted-foreground">Throughput</span>
                        <span className="text-right text-foreground">{core.perf}</span>
                      </div>
                      <div className="flex justify-between py-2 gap-3">
                        <span className="text-muted-foreground">LiteX</span>
                        <span className="text-right text-foreground">{core.compat}</span>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {core.strengths.map((s) => (
                        <li key={s} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    variant={isActive ? 'outline' : 'default'}
                    onClick={() => applyCore(core.kind)}
                    className="w-full"
                  >
                    {isActive ? `Apply Profile to ${core.title}` : `Switch SoC to ${core.title}`}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
