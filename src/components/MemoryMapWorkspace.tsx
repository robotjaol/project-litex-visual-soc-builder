import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { PERIPHERAL_REGISTERS } from '@/src/domain/catalog';
import { useSoc } from '@/src/store/socStore';
import { formatBytes, formatHex, parseHexOrDec } from '@/src/lib/utils';
import { Input } from './ui/input';
import { cn } from '@/src/lib/utils';

const MEM_COLORS: Record<string, string> = {
  rom: '#047857',
  sram: '#1d4ed8',
  psram: '#4338ca',
  sdram: '#4338ca',
  csr: '#0f766e',
};

export function MemoryMapWorkspace() {
  const { memoryRegions, dispatch } = useSoc();
  const [selectedId, setSelectedId] = useState<string | null>(memoryRegions[0]?.blockId ?? null);

  const overlapCount = memoryRegions.filter((r) => r.overlapsWith.length > 0).length;
  const unalignedCount = memoryRegions.filter((r) => !r.aligned).length;
  const internalKb = memoryRegions
    .filter((r) => r.memoryType === 'rom' || r.memoryType === 'sram')
    .reduce((acc, r) => acc + r.sizeBytes / 1024, 0);

  const activeRegion = memoryRegions.find((r) => r.blockId === selectedId) ?? memoryRegions[0];
  const regEntries = activeRegion ? PERIPHERAL_REGISTERS[activeRegion.kind] : undefined;

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Memory Map & Register Inspector
            </h1>
            <p className="text-xs text-muted-foreground">
              32-bit physical address allocation with live overlap detection, alignment checks, and CSR register previews.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <span>Internal BSRAM: <strong>{internalKb.toFixed(0)} KB</strong> / ~52 KB max</span>
            <span className={overlapCount > 0 ? 'text-destructive font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
              {overlapCount > 0 ? `${overlapCount} overlapping` : '0 overlaps'}
            </span>
          </div>
        </div>

        {/* Visual Address Space Band */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-foreground">Logical Address Segments (0x00000000 – 0xFFFFFFFF)</h2>
            <span className="text-[11px] text-muted-foreground">Not to linear scale; grouped by aperture</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {memoryRegions.map((r) => {
              const hasOverlap = r.overlapsWith.length > 0;
              const isSelected = activeRegion?.blockId === r.blockId;
              return (
                <button
                  key={r.blockId}
                  type="button"
                  onClick={() => {
                    setSelectedId(r.blockId);
                    dispatch({ type: 'SELECT_BLOCKS', ids: [r.blockId] });
                  }}
                  className={cn(
                    'rounded-md border p-3 text-left transition-colors cursor-pointer',
                    hasOverlap
                      ? 'border-destructive bg-red-50/60 dark:bg-red-950/30'
                      : isSelected
                        ? 'border-primary bg-accent/50'
                        : 'border-border bg-surface hover:border-slate-400 dark:hover:border-slate-600'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground truncate">{r.name}</span>
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: hasOverlap ? '#dc2626' : MEM_COLORS[r.memoryType] }}
                    />
                  </div>
                  <div className="mt-1.5 font-mono text-[11px] tabular-nums text-foreground">
                    {formatHex(r.baseAddress)} – {formatHex(r.endAddress - 1)}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                    <span>{r.memoryType.toUpperCase()} · {formatBytes(r.sizeBytes)}</span>
                    {r.irqNumber !== undefined && <span>IRQ {r.irqNumber}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Editable Memory Map Table */}
        <section className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-xs font-semibold text-foreground">Region Allocation Table</h2>
            <span className="text-[11px] text-muted-foreground">
              {unalignedCount === 0 ? 'All regions naturally aligned' : `${unalignedCount} alignment warning(s)`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Region</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Base Address (Hex)</th>
                  <th className="px-4 py-2.5 font-medium">Size (Bytes)</th>
                  <th className="px-4 py-2.5 font-medium">End Address</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {memoryRegions.map((r) => {
                  const hasOverlap = r.overlapsWith.length > 0;
                  return (
                    <tr
                      key={r.blockId}
                      onClick={() => setSelectedId(r.blockId)}
                      className={cn(
                        'transition-colors hover:bg-surface/70 cursor-pointer',
                        activeRegion?.blockId === r.blockId && 'bg-accent/30'
                      )}
                    >
                      <td className="px-4 py-2.5 font-medium text-foreground">{r.name}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                        {r.memoryType.toUpperCase()}
                      </td>
                      <td className="px-4 py-2.5">
                        <Input
                          className="h-7 w-32 font-mono text-[11px] tabular-nums"
                          key={`${r.blockId}-${r.baseAddress}`}
                          defaultValue={formatHex(r.baseAddress)}
                          onBlur={(e) => {
                            const val = parseHexOrDec(e.target.value);
                            if (val !== null) {
                              dispatch({
                                type: 'UPDATE_BLOCK',
                                id: r.blockId,
                                patch: { baseAddress: val >>> 0 },
                              });
                            }
                          }}
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <Input
                          type="number"
                          min={256}
                          step={r.memoryType === 'csr' ? 2048 : 4096}
                          className="h-7 w-28 font-mono text-[11px] tabular-nums"
                          value={r.sizeBytes}
                          onChange={(e) => {
                            const nextSize = Math.max(256, Number(e.target.value) || 2048);
                            dispatch({
                              type: 'UPDATE_BLOCK',
                              id: r.blockId,
                              patch: { sizeBytes: nextSize },
                            });
                          }}
                        />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                        {formatHex(r.endAddress - 1)}
                      </td>
                      <td className="px-4 py-2.5">
                        {hasOverlap ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Overlaps {r.overlapsWith.join(', ')}
                          </span>
                        ) : !r.aligned ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Unaligned
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Valid
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Peripheral Register Map */}
        {activeRegion && regEntries && (
          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-foreground">
                CSR Register Map — {activeRegion.name} ({formatHex(activeRegion.baseAddress)})
              </h2>
              <span className="font-mono text-[10px] text-muted-foreground">Reference LiteX CSR offsets</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Offset</th>
                    <th className="px-4 py-2 font-medium">Absolute</th>
                    <th className="px-4 py-2 font-medium">Register</th>
                    <th className="px-4 py-2 font-medium">Access</th>
                    <th className="px-4 py-2 font-medium">Width</th>
                    <th className="px-4 py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono text-[11px] tabular-nums">
                  {regEntries.map((reg) => (
                    <tr key={reg.name}>
                      <td className="px-4 py-2 text-muted-foreground">+{formatHex(reg.offset, 2)}</td>
                      <td className="px-4 py-2 text-foreground">{formatHex(activeRegion.baseAddress + reg.offset)}</td>
                      <td className="px-4 py-2 font-semibold text-foreground">{reg.name}</td>
                      <td className="px-4 py-2 text-muted-foreground">{reg.access}</td>
                      <td className="px-4 py-2 text-muted-foreground">{reg.width}b</td>
                      <td className="px-4 py-2 font-sans text-muted-foreground">{reg.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
