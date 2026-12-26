import React, { useState } from 'react';
import {
  Trash2,
  Copy,
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { CATEGORY_META, PERIPHERAL_REGISTERS } from '@/src/domain/catalog';
import { estimateBlockResources } from '@/src/domain/resources';
import { useSoc } from '@/src/store/socStore';
import { formatHex, parseHexOrDec, cn } from '@/src/lib/utils';
import { Button } from './ui/button';
import { Input, Label, Select } from './ui/input';
import { Switch } from './ui/primitives';

function Disclosure({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border/80">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-surface/70 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          )}
          {title}
        </span>
        {summary && (
          <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[115px]">
            {summary}
          </span>
        )}
      </button>
      {open && <div className="px-4 pb-3.5 pt-1 space-y-2.5 animate-disclosure">{children}</div>}
    </div>
  );
}

export function PropertyInspector() {
  const { state, dispatch, selectedBlock, issues, resources } = useSoc();

  if (!selectedBlock) {
    const errors = issues.filter((i) => i.severity === 'error');
    const warnings = issues.filter((i) => i.severity === 'warning');
    const infos = issues.filter((i) => i.severity === 'info');

    return (
      <aside
        aria-label="Design validation and project summary"
        className="flex h-full w-72 shrink-0 flex-col border-l border-border bg-card overflow-y-auto"
      >
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-xs font-semibold text-foreground">Overview</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Click a block to configure it.
          </p>
        </div>

        <Disclosure
          title="Utilization"
          summary={`${resources.utilizationPct.lut}% LUT`}
          defaultOpen
        >
          <div className="space-y-2">
            {[
              { label: 'LUT4', used: resources.totalEffective.lut, cap: resources.capacity.lut, pct: resources.utilizationPct.lut },
              { label: 'FF', used: resources.totalEffective.ff, cap: resources.capacity.ff, pct: resources.utilizationPct.ff },
              { label: 'BSRAM', used: resources.totalEffective.bsram, cap: resources.capacity.bsram, pct: resources.utilizationPct.bsram },
              { label: 'DSP', used: resources.totalEffective.dsp, cap: resources.capacity.dsp, pct: resources.utilizationPct.dsp },
            ].map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-foreground">{m.label}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {m.used}/{m.cap}
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      'h-full transition-all',
                      m.pct > 90 ? 'bg-destructive' : m.pct > 75 ? 'bg-amber-500' : 'bg-primary'
                    )}
                    style={{ width: `${Math.min(100, m.pct)}%` }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_VIEW', view: 'resources' })}
              className="pt-1 text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Open Resource Table
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </Disclosure>

        <Disclosure
          title="Readiness"
          summary={`${errors.length}E · ${warnings.length}W`}
          defaultOpen={errors.length > 0}
        >
          {errors.length === 0 && warnings.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Ready to simulate build.</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {[...errors, ...warnings, ...infos].map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => {
                    if (issue.blockId) dispatch({ type: 'SELECT_BLOCKS', ids: [issue.blockId] });
                    else if (issue.category === 'pins') dispatch({ type: 'SET_VIEW', view: 'pins' });
                    else if (issue.category === 'memory') dispatch({ type: 'SET_VIEW', view: 'memory' });
                  }}
                  className="w-full rounded-md border border-border/80 bg-surface p-2 text-left transition-colors hover:border-slate-400 dark:hover:border-slate-600 cursor-pointer"
                >
                  <div className="flex items-start gap-1.5">
                    {issue.severity === 'error' ? (
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-foreground leading-snug">{issue.title}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Disclosure>
      </aside>
    );
  }

  const meta = CATEGORY_META[selectedBlock.category];
  const blockIssues = issues.filter((i) => i.blockId === selectedBlock.id);
  const est = estimateBlockResources(selectedBlock);
  const blockPins = state.project.pinConstraints.filter((p) => p.blockId === selectedBlock.id);
  const regMap = PERIPHERAL_REGISTERS[selectedBlock.kind];

  const updateParam = (key: string, value: string | number | boolean) => {
    const nextParams: Record<string, string | number | boolean> = { [key]: value };
    if (selectedBlock.category === 'cpu' && (key === 'mulDiv' || key === 'compressed')) {
      const m = key === 'mulDiv' ? Boolean(value) : Boolean(selectedBlock.params.mulDiv);
      const c = key === 'compressed' ? Boolean(value) : Boolean(selectedBlock.params.compressed);
      nextParams.isaExtensions = `RV32I${m ? 'M' : ''}${c ? 'C' : ''}`;
    }
    dispatch({ type: 'UPDATE_BLOCK_PARAMS', id: selectedBlock.id, params: nextParams });
  };

  return (
    <aside
      aria-label="Block property inspector"
      className="flex h-full w-72 shrink-0 flex-col border-l border-border bg-card overflow-y-auto"
    >
      {/* Compact Header */}
      <div className="border-b border-border px-4 py-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="h-2 w-2 rounded-sm shrink-0" style={{ backgroundColor: meta.accent }} />
            <span className="text-[11px] font-medium text-muted-foreground truncate">
              {meta.label}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Duplicate ${selectedBlock.name}`}
              title="Duplicate"
              onClick={() => dispatch({ type: 'DUPLICATE_BLOCK', id: selectedBlock.id })}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${selectedBlock.name}`}
              title="Delete"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => dispatch({ type: 'DELETE_BLOCKS', ids: [selectedBlock.id] })}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <Input
          value={selectedBlock.name}
          aria-label="Block name"
          onChange={(e) => dispatch({ type: 'UPDATE_BLOCK', id: selectedBlock.id, patch: { name: e.target.value } })}
          className="font-semibold text-sm h-8"
        />

        {blockIssues.length > 0 && (
          <div className="space-y-1">
            {blockIssues.map((iss) => (
              <div
                key={iss.id}
                className={
                  iss.severity === 'error'
                    ? 'rounded bg-red-50/80 dark:bg-red-950/40 px-2 py-1.5 text-[11px] text-red-900 dark:text-red-200'
                    : 'rounded bg-amber-50/80 dark:bg-amber-950/40 px-2 py-1.5 text-[11px] text-amber-900 dark:text-amber-200'
                }
              >
                {iss.title}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Primary Disclosure: Address Space */}
      {selectedBlock.baseAddress !== undefined && selectedBlock.sizeBytes !== undefined && (
        <Disclosure
          title="Address & IRQ"
          summary={formatHex(selectedBlock.baseAddress)}
          defaultOpen
        >
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="insp-base">Base (Hex)</Label>
              <Input
                id="insp-base"
                className="font-mono tabular-nums"
                defaultValue={formatHex(selectedBlock.baseAddress)}
                key={`base-${selectedBlock.id}-${selectedBlock.baseAddress}`}
                onBlur={(e) => {
                  const parsed = parseHexOrDec(e.target.value);
                  if (parsed !== null) {
                    dispatch({
                      type: 'UPDATE_BLOCK',
                      id: selectedBlock.id,
                      patch: { baseAddress: parsed >>> 0 },
                    });
                  }
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="insp-size">Size (B)</Label>
              <Input
                id="insp-size"
                type="number"
                min={256}
                step={selectedBlock.memoryType === 'csr' ? 2048 : 4096}
                className="font-mono tabular-nums"
                value={selectedBlock.sizeBytes}
                onChange={(e) => {
                  const val = Math.max(256, Number(e.target.value) || 2048);
                  dispatch({
                    type: 'UPDATE_BLOCK',
                    id: selectedBlock.id,
                    patch: { sizeBytes: val },
                  });
                }}
              />
            </div>
          </div>
          {selectedBlock.irqNumber !== undefined && (
            <div className="space-y-1">
              <Label htmlFor="insp-irq">IRQ Line</Label>
              <Input
                id="insp-irq"
                type="number"
                min={0}
                max={31}
                className="font-mono tabular-nums"
                value={selectedBlock.irqNumber}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_BLOCK',
                    id: selectedBlock.id,
                    patch: { irqNumber: Math.max(0, Math.min(31, Number(e.target.value) || 0)) },
                  })
                }
              />
            </div>
          )}
        </Disclosure>
      )}

      {/* Primary Disclosure: Parameters */}
      {Object.keys(selectedBlock.params).length > 0 && (
        <Disclosure
          title="Parameters"
          summary={`${Object.keys(selectedBlock.params).length}`}
          defaultOpen
        >
          {Object.entries(selectedBlock.params).map(([key, value]) => {
            if (typeof value === 'boolean') {
              return (
                <div key={key} className="flex items-center justify-between gap-2 py-0.5">
                  <Label htmlFor={`p-${key}`} className="text-foreground font-normal">
                    {key}
                  </Label>
                  <Switch
                    id={`p-${key}`}
                    checked={value}
                    onCheckedChange={(checked) => updateParam(key, checked)}
                  />
                </div>
              );
            }
            if (key === 'variant') {
              return (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`p-${key}`}>variant</Label>
                  <Select
                    id={`p-${key}`}
                    value={String(value)}
                    onChange={(e) => updateParam(key, e.target.value)}
                  >
                    <option value="minimal">minimal</option>
                    <option value="standard">standard</option>
                    <option value="full">full</option>
                  </Select>
                </div>
              );
            }
            if (key === 'baudRate') {
              return (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`p-${key}`}>baudRate</Label>
                  <Select
                    id={`p-${key}`}
                    value={String(value)}
                    onChange={(e) => updateParam(key, Number(e.target.value))}
                  >
                    <option value={9600}>9600</option>
                    <option value={57600}>57600</option>
                    <option value={115200}>115200</option>
                    <option value={230400}>230400</option>
                    <option value={921600}>921600</option>
                  </Select>
                </div>
              );
            }
            return (
              <div key={key} className="space-y-1">
                <Label htmlFor={`p-${key}`}>{key}</Label>
                <Input
                  id={`p-${key}`}
                  type={typeof value === 'number' ? 'number' : 'text'}
                  value={String(value)}
                  className="font-mono"
                  onChange={(e) =>
                    updateParam(
                      key,
                      typeof value === 'number' ? Number(e.target.value) : e.target.value
                    )
                  }
                />
              </div>
            );
          })}
          {selectedBlock.category === 'cpu' && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_VIEW', view: 'riscv' })}
              className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
            >
              Compare PicoRV32 vs VexRiscv →
            </button>
          )}
        </Disclosure>
      )}

      {/* Secondary Disclosures (collapsed by default for Apple-clean density) */}
      {selectedBlock.kind !== 'clock_gen' &&
        selectedBlock.kind !== 'pin_interface' &&
        selectedBlock.kind !== 'subsystem_group' && (
          <Disclosure title="Clock & Reset" summary={selectedBlock.clockDomain ?? 'sys'}>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="insp-clk">Clock</Label>
                <Select
                  id="insp-clk"
                  value={selectedBlock.clockDomain ?? 'sys'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_BLOCK',
                      id: selectedBlock.id,
                      patch: { clockDomain: e.target.value },
                    })
                  }
                >
                  <option value="sys">sys ({state.project.primaryClockMhz} MHz)</option>
                  <option value="aux">aux (54 MHz)</option>
                  <option value="io_slow">io_slow (13.5 MHz)</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="insp-rst">Reset</Label>
                <Input
                  id="insp-rst"
                  value={selectedBlock.resetSignal ?? 'sys_rst'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_BLOCK',
                      id: selectedBlock.id,
                      patch: { resetSignal: e.target.value },
                    })
                  }
                  className="font-mono"
                />
              </div>
            </div>
          </Disclosure>
        )}

      {selectedBlock.kind !== 'subsystem_group' && selectedBlock.kind !== 'pin_interface' && (
        <Disclosure title="Resources" summary={`${est.usage.lut} LUT`}>
          <div className="grid grid-cols-4 gap-1.5 rounded-md bg-surface p-2 text-center font-mono text-[10px] tabular-nums">
            <div><div className="text-muted-foreground">LUT</div><div className="font-semibold">{est.usage.lut}</div></div>
            <div><div className="text-muted-foreground">FF</div><div className="font-semibold">{est.usage.ff}</div></div>
            <div><div className="text-muted-foreground">BRAM</div><div className="font-semibold">{est.usage.bsram}</div></div>
            <div><div className="text-muted-foreground">DSP</div><div className="font-semibold">{est.usage.dsp}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="ov-lut">LUT Override</Label>
              <Input
                id="ov-lut"
                type="number"
                placeholder={`${est.usage.lut}`}
                className="font-mono tabular-nums"
                value={selectedBlock.resourceOverride?.lut ?? ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                  dispatch({
                    type: 'UPDATE_BLOCK',
                    id: selectedBlock.id,
                    patch: { resourceOverride: { ...selectedBlock.resourceOverride, lut: val } },
                  });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ov-bsram">BSRAM</Label>
              <Input
                id="ov-bsram"
                type="number"
                placeholder={`${est.usage.bsram}`}
                className="font-mono tabular-nums"
                value={selectedBlock.resourceOverride?.bsram ?? ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                  dispatch({
                    type: 'UPDATE_BLOCK',
                    id: selectedBlock.id,
                    patch: { resourceOverride: { ...selectedBlock.resourceOverride, bsram: val } },
                  });
                }}
              />
            </div>
          </div>
        </Disclosure>
      )}

      {blockPins.length > 0 && (
        <Disclosure title="FPGA Pins" summary={`${blockPins.length} mapped`}>
          <div className="divide-y divide-border rounded-md border border-border text-[11px]">
            {blockPins.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-2.5 py-1.5 font-mono">
                <span className="truncate">{p.signalName}</span>
                <span className={p.pin === 'UNASSIGNED' ? 'text-destructive' : 'text-muted-foreground'}>
                  P{p.pin}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'pins' })}
            className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
          >
            Edit in Board &amp; Pins →
          </button>
        </Disclosure>
      )}

      {regMap && (
        <Disclosure title="CSR Registers" summary={`${regMap.length} regs`}>
          <div className="divide-y divide-border rounded-md border border-border font-mono text-[10px]">
            {regMap.map((reg) => (
              <div key={reg.name} className="px-2.5 py-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-foreground">{reg.name}</span>
                  <span className="text-muted-foreground">+{formatHex(reg.offset, 2)} · {reg.access}</span>
                </div>
                <div className="mt-0.5 font-sans text-[10px] text-muted-foreground">{reg.description}</div>
              </div>
            ))}
          </div>
        </Disclosure>
      )}

      {selectedBlock.litexClass && (
        <Disclosure title="LiteX Reference">
          <div className="rounded bg-surface border border-border px-2 py-1.5 font-mono text-[10px] text-muted-foreground break-all">
            {selectedBlock.litexClass}
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {selectedBlock.description}
          </p>
        </Disclosure>
      )}
    </aside>
  );
}
