import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useSoc } from '@/src/store/socStore';
import { Button } from './ui/button';

export function DocsWorkspace() {
  const { dispatch } = useSoc();

  return (
    <div className="flex-1 overflow-y-auto bg-background p-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="border-b border-border pb-4 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            LiteX Integration Guide & Reference
          </h1>
          <p className="text-xs text-muted-foreground">
            How visual SoC blocks map to LiteX Python classes, Gowin platform constraints, and local OSS CAD Suite workflows.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">01. Visual Model to LiteX Mapping</h2>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-border text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Visual Block</th>
                  <th className="px-4 py-2.5 font-medium">LiteX Python Class / Parameter</th>
                  <th className="px-4 py-2.5 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-4 py-2.5 font-medium">VexRiscv / PicoRV32</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">SoCCore(cpu_type=..., cpu_variant=...)</td>
                  <td className="px-4 py-2.5 text-muted-foreground">Determines bus master topology (I/D vs unified WB)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium">Wishbone Interconnect</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">bus_standard="wishbone", csr_paging=...</td>
                  <td className="px-4 py-2.5 text-muted-foreground">32-bit default data & address width</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium">Boot ROM / Internal SRAM</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">integrated_rom_size / integrated_sram_size</td>
                  <td className="px-4 py-2.5 text-muted-foreground">Synthesized into GW1NR-9C 18 Kbit BSRAM blocks</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium">UART / Timer0</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">with_uart=True, with_timer=True</td>
                  <td className="px-4 py-2.5 text-muted-foreground">CSR registers auto-mapped starting at 0xF0001000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium">CRG / rPLL</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">litex.soc.cores.clock.gowin_gw1n.GW1NPLL</td>
                  <td className="px-4 py-2.5 text-muted-foreground">Derives sys_clk from the 27 MHz reference crystal</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium">Tang Nano 9K Pads</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">platform_tangnano9k.py & tangnano9k.cst</td>
                  <td className="px-4 py-2.5 text-muted-foreground">Pin locations flagged reference until confirmed</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">02. Running the Exported Project Locally</h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Export the ZIP archive from the Code workspace. With Python 3, LiteX, LiteX-Boards, and the open-source Gowin toolchain (OSS CAD Suite: Yosys, nextpnr-gowin, Project Apicula, openFPGALoader) installed locally:
          </p>
          <pre className="rounded-lg border border-border bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed">
{`# 1. Unzip the exported SoC package
unzip tangnano9k_litex_base_soc.zip && cd tangnano9k_litex_base_soc

# 2. Verify pin constraints in tangnano9k.cst against your board schematic

# 3. Preview generated LiteX build commands (edit soc.py run=True to elaborate)
python3 build.py

# 4. Program Tang Nano 9K SRAM (volatile) once bitstream is built
openFPGALoader -b tangnano9k build/tangnano9k.fs`}
          </pre>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">03. Engineering Transparency</h2>
          <div className="rounded-lg border border-border bg-surface p-4 text-xs text-muted-foreground space-y-2 leading-relaxed">
            <p>
              <strong className="text-foreground">Reference Pin Data:</strong> Published Tang Nano 9K pin conventions are pre-populated as starting points. Always cross-check exact pin locations, active-low LED/button polarities, and Bank 1/2/3 I/O voltages against your physical board revision schematic.
            </p>
            <p>
              <strong className="text-foreground">Resource Estimates:</strong> LUT4, flip-flop, BSRAM, and DSP numbers are heuristic models calibrated to typical Gowin GW1NR-9C LiteX footprints. True utilization is determined only after running Yosys synthesis and nextpnr-gowin place-and-route locally.
            </p>
          </div>
          <div className="pt-2">
            <Button variant="outline" size="sm" onClick={() => dispatch({ type: 'SET_VIEW', view: 'code' })}>
              Inspect Generated Source Files
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
