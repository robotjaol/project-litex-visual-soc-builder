import { TANG_NANO_9K_PROFILE, computeRpllApprox } from './tangNano9k';
import { buildMemoryRegions } from './validation';
import { estimateProjectResources } from './resources';
import type { GeneratedFile, SocProject } from './types';
import { formatHex, sanitizeIdentifier } from '../lib/utils';

export function generateProjectFiles(project: SocProject): GeneratedFile[] {
  const cpu = project.blocks.find((b) => b.category === 'cpu');
  const bus = project.blocks.find((b) => b.kind === 'wishbone_interconnect');
  const crg = project.blocks.find((b) => b.kind === 'clock_gen');
  const rst = project.blocks.find((b) => b.kind === 'reset_ctrl');
  const rom = project.blocks.find((b) => b.kind === 'rom');
  const sram = project.blocks.find((b) => b.kind === 'sram');
  const uart = project.blocks.find((b) => b.kind === 'uart');
  const gpios = project.blocks.filter((b) => b.kind === 'gpio');
  const timers = project.blocks.filter((b) => b.kind === 'timer');
  const spis = project.blocks.filter((b) => b.kind === 'spi');
  const i2cs = project.blocks.filter((b) => b.kind === 'i2c');
  const dbg = project.blocks.find((b) => b.kind === 'debug_jtag');
  const axiBridge = project.blocks.find((b) => b.kind === 'axi_lite_bridge');
  const sdram = project.blocks.find((b) => b.kind === 'sdram_ctrl');

  const inputMhz = Number(crg?.params.inputMhz ?? project.inputClockMhz ?? 27);
  const sysMhz = Number(crg?.params.outputMhz ?? project.primaryClockMhz ?? 27);
  const usePll = Boolean(crg?.params.usePll ?? sysMhz !== inputMhz);
  const pllApprox = computeRpllApprox(inputMhz, sysMhz);

  const romBytes = Number(rom?.sizeBytes ?? 0);
  const sramBytes = Number(sram?.sizeBytes ?? 0);
  const uartBaud = Number(uart?.params.baudRate ?? project.uartBaudRate ?? 115200);
  const cpuType = cpu ? cpu.kind : 'none';
  const cpuVariant = cpu ? String(cpu.params.variant ?? 'minimal') : 'minimal';
  const cpuResetAddr = cpu ? String(cpu.params.resetAddress ?? '0x00000000') : '0x00000000';

  const regions = buildMemoryRegions(project);
  const resources = estimateProjectResources(project);

  // 1. LiteX Python SoC configuration (soc.py)
  const memMapLines = regions
    .map(
      (r) =>
        `        "${sanitizeIdentifier(r.name)}": ${formatHex(r.baseAddress)},  # ${r.sizeBytes} bytes (${r.memoryType.toUpperCase()})`
    )
    .join('\n');

  const peripheralLines: string[] = [];
  if (uart) {
    peripheralLines.push(
      `        # ${uart.name} (${formatHex(uart.baseAddress ?? 0xf0001000)}, IRQ ${uart.irqNumber ?? 0})`,
      `        # Configure FIFO depths (${uart.params.rxFifoDepth ?? 16}/${uart.params.txFifoDepth ?? 16}) via LiteX UART parameters`,
      `        self.uart_baudrate = ${uartBaud}`
    );
  }
  gpios.forEach((g, idx) => {
    peripheralLines.push(
      `        # ${g.name} (${formatHex(g.baseAddress ?? 0xf0001800)}, ${g.params.width ?? 4}-bit ${g.params.activeLow ? 'active-low' : 'active-high'})`,
      `        gpio_pads_${idx} = platform.request_all("user_led") if ${g.params.mode === 'output' ? 'True' : 'False'} else platform.request_all("user_btn")`,
      `        self.submodules.${sanitizeIdentifier(g.name)} = GPIOTristate(gpio_pads_${idx})`
    );
  });
  timers.forEach((t) => {
    peripheralLines.push(
      `        # ${t.name} (${formatHex(t.baseAddress ?? 0xf0002000)}, IRQ ${t.irqNumber ?? 'auto'})`,
      `        # LiteX BaseSoC includes timer0 by default when with_timer=True`
    );
  });
  spis.forEach((s) => {
    peripheralLines.push(
      `        # ${s.name} (${formatHex(s.baseAddress ?? 0xf0002800)}, ${s.params.spiClockMhz ?? 6.75} MHz)`,
      `        self.submodules.${sanitizeIdentifier(s.name)} = SPIMaster(platform.request("spiflash"), data_width=${s.params.dataWidth ?? 8}, sys_clk_freq=sys_clk_freq, spi_clk_freq=${Number(s.params.spiClockMhz ?? 6.75) * 1e6})`
    );
  });
  i2cs.forEach((i) => {
    peripheralLines.push(
      `        # ${i.name} (${formatHex(i.baseAddress ?? 0xf0003000)}, ${i.params.speedKhz ?? 100} kHz)`,
      `        self.submodules.${sanitizeIdentifier(i.name)} = I2CMaster(platform.request("i2c"))`
    );
  });
  if (axiBridge) {
    peripheralLines.push(
      `        # Wishbone to AXI4-Lite adapter (${axiBridge.name})`,
      `        self.axi_bus = axi.AXILiteInterface(data_width=${axiBridge.params.dataWidth ?? 32}, address_width=${axiBridge.params.addressWidth ?? 32})`,
      `        self.submodules.${sanitizeIdentifier(axiBridge.name)} = axi.Wishbone2AXILite(self.bus.masters[0], self.axi_bus)`
    );
  }
  if (dbg) {
    peripheralLines.push(
      `        # Debug bridge (${dbg.params.bridgeType ?? 'uartbone'})`,
      `        self.add_uartbone(name="serial", baudrate=${dbg.params.baudRate ?? 115200})  # verify UART sharing`
    );
  }
  if (sdram) {
    peripheralLines.push(
      `        # NOTE: GW1NR-9C embeds 64 Mbit PSRAM (HyperRAM-like); verify board IP before enabling:`,
      `        # self.submodules.psram = ...  # ${sdram.name} @ ${formatHex(sdram.baseAddress ?? 0x40000000)}`
    );
  }

  const socPy = `#!/usr/bin/env python3
"""
Generated by LiteX Visual SoC Builder (client-side deterministic generator)
Project: ${project.name}
Target:  ${TANG_NANO_9K_PROFILE.boardName} (${TANG_NANO_9K_PROFILE.fpgaPart})
Updated: ${project.updatedAt}

Note: Review reference pin constraints and optional IP modules before synthesis.
"""

from migen import *
from migen.genlib.resetsync import AsyncResetSynchronizer
from litex.soc.integration.soc_core import SoCCore
from litex.soc.integration.builder import Builder
from litex.soc.cores.clock.gowin_gw1n import GW1NPLL
from litex.soc.cores.gpio import GPIOTristate
${spis.length > 0 ? 'from litex.soc.cores.spi import SPIMaster\n' : ''}${i2cs.length > 0 ? 'from litex.soc.cores.bitbang import I2CMaster\n' : ''}${axiBridge ? 'from litex.soc.interconnect import axi\n' : ''}
from platform_tangnano9k import Platform


class _CRG(Module):
    def __init__(self, platform, sys_clk_freq):
        self.rst = Signal()
        self.clock_domains.cd_sys = ClockDomain()

        clk27 = platform.request("clk27")
        rst_n = platform.request("rst_n")
${
  usePll
    ? `
        # Gowin rPLL approximation: ${inputMhz} MHz -> ${sysMhz} MHz (actual ~${pllApprox.actualMhz} MHz)
        self.submodules.pll = pll = GW1NPLL(devicename=platform.devicename, device=platform.device)
        self.comb += pll.reset.eq(${rst?.params.activeLowInput !== false ? '~rst_n' : 'rst_n'})
        pll.register_clkin(clk27, ${inputMhz}e6)
        pll.create_clkout(self.cd_sys, sys_clk_freq)
`
    : `
        # Direct crystal clock (rPLL bypassed)
        self.comb += self.cd_sys.clk.eq(clk27)
        self.specials += AsyncResetSynchronizer(self.cd_sys, ${rst?.params.activeLowInput !== false ? '~rst_n' : 'rst_n'} | self.rst)
`
}

class ${sanitizeIdentifier(project.name).replace(/(^|_)([a-z])/g, (_, __, c: string) => c.toUpperCase())}SoC(SoCCore):
    # Reference address map derived from visual model
    mem_map = {
${memMapLines || '        # No memory-mapped regions defined'}
    }

    def __init__(self, sys_clk_freq=int(${sysMhz}e6), **kwargs):
        platform = Platform()
        self.submodules.crg = _CRG(platform, sys_clk_freq)

        SoCCore.__init__(
            self,
            platform,
            sys_clk_freq,
            ident="${project.name}",
            ident_version=True,
            cpu_type="${cpuType}",
            cpu_variant="${cpuVariant}",
            cpu_reset_address=${cpuResetAddr},
            integrated_rom_size=${romBytes},
            integrated_sram_size=${sramBytes},
            with_uart=${uart ? 'True' : 'False'},
            uart_baudrate=${uartBaud},
            with_timer=${timers.length > 0 ? 'True' : 'False'},
            bus_standard="wishbone",
            bus_data_width=${bus?.params.dataWidth ?? 32},
            csr_data_width=${bus?.params.csrDataWidth ?? 32},
            csr_paging=${bus?.params.csrPaging ?? 2048},
            **kwargs,
        )

${peripheralLines.length > 0 ? peripheralLines.join('\n') : '        # No additional custom peripherals configured'}


def main():
    soc = ${sanitizeIdentifier(project.name).replace(/(^|_)([a-z])/g, (_, __, c: string) => c.toUpperCase())}SoC()
    builder = Builder(soc, output_dir="build/tang_nano_9k", csr_csv="csr.csv")
    builder.build(run=False)  # Set run=True when Gowin OSS CAD Suite is installed locally


if __name__ == "__main__":
    main()
`;

  // 2. Platform file (platform_tangnano9k.py)
  const ioEntries = project.pinConstraints
    .map((pc) => {
      const pinVal = pc.pin && pc.pin !== 'UNASSIGNED' ? pc.pin : 'TBD';
      const pull = pc.pullMode === 'UP' ? 'PULL_MODE=UP' : pc.pullMode === 'DOWN' ? 'PULL_MODE=DOWN' : 'PULL_MODE=NONE';
      const tag = pc.verification === 'user-confirmed' ? 'USER-CONFIRMED' : 'REFERENCE - VERIFY';
      return `    ("${pc.signalName}", 0, Pins("${pinVal}"), IOStandard("${pc.ioStandard}"), Misc("${pull}")),  # ${tag}`;
    })
    .join('\n');

  const platformPy = `"""
Reference platform definition for ${TANG_NANO_9K_PROFILE.boardName}.
FPGA: ${TANG_NANO_9K_PROFILE.fpgaPart} (${TANG_NANO_9K_PROFILE.package})

WARNING: Pin constraints marked "REFERENCE - VERIFY" must be cross-checked
against your Sipeed Tang Nano 9K schematic before generating a bitstream.
"""

from litex.build.generic_platform import Pins, IOStandard, Misc
from litex.build.gowin.platform import GowinPlatform

_io = [
${ioEntries || '    # No pin constraints mapped'}
]


class Platform(GowinPlatform):
    default_clk_name = "clk27"
    default_clk_period = ${(1000 / inputMhz).toFixed(3)}

    def __init__(self, toolchain="gowin"):
        GowinPlatform.__init__(
            self,
            device="${TANG_NANO_9K_PROFILE.fpgaPart}",
            io=_io,
            toolchain=toolchain,
            devicename="GW1NR-9C",
        )
`;

  // 3. Gowin physical constraints (tangnano9k.cst)
  const cstLines = project.pinConstraints
    .map((pc) => {
      const comment = pc.verification === 'user-confirmed' ? 'USER-CONFIRMED' : `REFERENCE (${pc.verification}) - verify pinout`;
      if (!pc.pin || pc.pin === 'UNASSIGNED') {
        return `// UNASSIGNED: ${pc.signalName} (${pc.direction}, ${pc.ioStandard}) -- assign pin before nextpnr-gowin`;
      }
      const attrs: string[] = [`IO_TYPE=${pc.ioStandard}`];
      if (pc.pullMode !== 'NONE') attrs.push(`PULL_MODE=${pc.pullMode}`);
      if (pc.driveMa && pc.direction !== 'IN') attrs.push(`DRIVE=${pc.driveMa}`);
      return [
        `// ${pc.signalName} — ${pc.boardFunction ?? 'SoC signal'} [${comment}]`,
        `IO_LOC "${pc.signalName}" ${pc.pin};`,
        `IO_PORT "${pc.signalName}" ${attrs.join(' ')};`,
      ].join('\n');
    })
    .join('\n\n');

  const cstContent = `// Gowin Physical Constraints File (tangnano9k.cst)
// Project: ${project.name}
// Board:   ${TANG_NANO_9K_PROFILE.boardName} (${TANG_NANO_9K_PROFILE.fpgaPart})
// Notice:  Verify all REFERENCE constraints against your board revision schematic.

${cstLines}
`;

  // 4. Verilog top-level integration wrapper (top.v)
  const verilogPorts = project.pinConstraints
    .map((pc) => {
      const dir = pc.direction === 'IN' ? 'input  wire' : pc.direction === 'OUT' ? 'output wire' : 'inout  wire';
      const safeName = sanitizeIdentifier(pc.signalName);
      return `    ${dir} ${safeName}`;
    })
    .join(',\n');

  const topV = `// Top-level Verilog Integration Template
// Project: ${project.name}
// Target:  ${TANG_NANO_9K_PROFILE.fpgaPart} (${TANG_NANO_9K_PROFILE.boardName})
// Core:    ${cpu ? `${cpu.name} (${cpu.params.isaExtensions ?? 'RV32I'}, ${cpuVariant})` : 'No CPU selected'}
// Clock:   ${inputMhz} MHz input -> ${sysMhz} MHz sys_clk (${usePll ? 'rPLL' : 'direct'})

\`timescale 1ns / 1ps

module ${sanitizeIdentifier(project.name)}_top (
${verilogPorts || '    input wire clk27,\n    input wire rst_n'}
);

    // Internal Wishbone / CSR buses synthesized by LiteX gateware generator
    wire sys_clk;
    wire sys_rst;

    // Instantiate LiteX-generated SoC netlist (after running: python3 soc.py)
    /*
    tangnano9k_litex_soc u_soc (
        .clk27(clk27),
        .rst_n(rst_n)
${project.pinConstraints
  .filter((p) => p.signalName !== 'clk27' && p.signalName !== 'rst_n')
  .map((p) => {
    const s = sanitizeIdentifier(p.signalName);
    return `        ,.${s}(${s})`;
  })
  .join('\n')}
    );
    */

    // Placeholder tie-offs for standalone RTL linting prior to LiteX emission
    assign sys_clk = ${project.pinConstraints.some((p) => p.signalName === 'clk27') ? 'clk27' : "1'b0"};
    assign sys_rst = ${project.pinConstraints.some((p) => p.signalName === 'rst_n') ? '~rst_n' : "1'b0"};

endmodule
`;

  // 5. Memory Map JSON (memory_map.json)
  const memMapJson = JSON.stringify(
    {
      project: project.name,
      target: TANG_NANO_9K_PROFILE.fpgaPart,
      cpu: cpu ? { kind: cpu.kind, variant: cpuVariant, isa: cpu.params.isaExtensions, resetAddress: cpuResetAddr } : null,
      clockMhz: { input: inputMhz, sys: sysMhz, usePll },
      regions: regions.map((r) => ({
        name: r.name,
        type: r.memoryType,
        baseAddress: formatHex(r.baseAddress),
        endAddress: formatHex(r.endAddress),
        sizeBytes: r.sizeBytes,
        aligned: r.aligned,
        irq: r.irqNumber ?? null,
        overlaps: r.overlapsWith,
      })),
      estimatedResources: resources.totalEffective,
      note: 'Resource estimates are calculated approximations, not Yosys/nextpnr synthesis outputs.',
    },
    null,
    2
  );

  // 6. C Header (memory_map.h)
  const headerDefs = regions
    .map((r) => {
      const sym = sanitizeIdentifier(r.name).toUpperCase();
      return [
        `#define ${sym}_BASE      (${formatHex(r.baseAddress)}UL)`,
        `#define ${sym}_SIZE      (${r.sizeBytes}UL)`,
        r.irqNumber !== undefined ? `#define ${sym}_IRQ       (${r.irqNumber})` : null,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  const memoryMapH = `/* Auto-generated by LiteX Visual SoC Builder */
#ifndef LITEX_VISUAL_SOC_MEMORY_MAP_H
#define LITEX_VISUAL_SOC_MEMORY_MAP_H

#define SOC_SYS_CLK_FREQ_HZ   (${Math.round(sysMhz * 1_000_000)}UL)
#define SOC_UART_BAUDRATE     (${uartBaud}UL)

${headerDefs || '/* No memory-mapped regions configured */'}

#endif /* LITEX_VISUAL_SOC_MEMORY_MAP_H */
`;

  // 7. Build Script (build.py)
  const buildPy = `#!/usr/bin/env python3
"""
Local Toolchain Build Script (Run outside browser with OSS CAD Suite + LiteX)
Target: ${TANG_NANO_9K_PROFILE.boardName}
"""
import subprocess
import sys

COMMANDS = [
    ["python3", "soc.py"],
    ["yosys", "-p", "read_verilog build/tang_nano_9k/gateware/sipeed_tang_nano_9k.v; synth_gowin -top sipeed_tang_nano_9k -json build/tangnano9k.json"],
    ["nextpnr-gowin", "--json", "build/tangnano9k.json", "--write", "build/pnr.json", "--device", "${TANG_NANO_9K_PROFILE.fpgaPart}", "--family", "GW1N-9C", "--cst", "tangnano9k.cst"],
    ["gowin_pack", "-d", "GW1N-9C", "-o", "build/tangnano9k.fs", "build/pnr.json"],
    ["openFPGALoader", "-b", "tangnano9k", "build/tangnano9k.fs"],
]

if __name__ == "__main__":
    print("Planned commands (review LiteX generated gateware paths before executing):")
    for cmd in COMMANDS:
        print("  " + " ".join(cmd))
    if "--run" in sys.argv:
        for cmd in COMMANDS:
            subprocess.run(cmd, check=True)
`;

  // 8. README.md
  const readmeMd = `# ${project.name}

Generated by **LiteX Visual SoC Builder** for **${TANG_NANO_9K_PROFILE.boardName}** (\`${TANG_NANO_9K_PROFILE.fpgaPart}\`).

## Architecture Summary
- **CPU Core**: ${cpu ? `${cpu.name} (${cpu.params.isaExtensions ?? 'RV32I'}, variant: ${cpuVariant})` : 'None'}
- **Bus Topology**: ${project.busTopology === 'wishbone' ? 'Wishbone B4 Shared' : 'Wishbone B4 + AXI4-Lite Bridge'}
- **Clock Domain**: ${inputMhz} MHz crystal → ${sysMhz} MHz \`sys_clk\` (${usePll ? `Gowin rPLL approx: ${pllApprox.actualMhz} MHz` : 'direct'})
- **Estimated Utilization (approx.)**: ${resources.totalEffective.lut} / ${resources.capacity.lut} LUT4 (${resources.utilizationPct.lut}%) · ${resources.totalEffective.bsram} / ${resources.capacity.bsram} BSRAM

## Files Included
- \`soc.py\` — LiteX SoC Python configuration
- \`platform_tangnano9k.py\` — Reference GowinPlatform pin map
- \`tangnano9k.cst\` — Physical pin constraints for nextpnr-gowin / Apicula
- \`top.v\` — Top-level Verilog integration template
- \`memory_map.json\` & \`memory_map.h\` — Address map exports
- \`build.py\` — Reference local OSS CAD Suite build script
- \`project.litex-soc.json\` — Full visual editor model for re-import

> **Important**: Confirm all reference pin mappings and bank voltages against your Tang Nano 9K schematic before programming real hardware.
`;

  // 9. Serialized project JSON
  const projectJson = JSON.stringify(project, null, 2);

  return [
    { path: 'soc.py', label: 'soc.py', language: 'python', description: 'LiteX Python SoC definition', content: socPy },
    { path: 'platform_tangnano9k.py', label: 'platform_tangnano9k.py', language: 'python', description: 'Reference Tang Nano 9K platform class', content: platformPy },
    { path: 'tangnano9k.cst', label: 'tangnano9k.cst', language: 'cst', description: 'Gowin physical pin constraints', content: cstContent },
    { path: 'top.v', label: 'top.v', language: 'verilog', description: 'Verilog top-level integration wrapper', content: topV },
    { path: 'memory_map.json', label: 'memory_map.json', language: 'json', description: 'Structured address space export', content: memMapJson },
    { path: 'memory_map.h', label: 'memory_map.h', language: 'c', description: 'C firmware address definitions', content: memoryMapH },
    { path: 'build.py', label: 'build.py', language: 'python', description: 'Reference OSS CAD Suite build script', content: buildPy },
    { path: 'README.md', label: 'README.md', language: 'markdown', description: 'Project overview and next steps', content: readmeMd },
    { path: 'project.litex-soc.json', label: 'project.litex-soc.json', language: 'json', description: 'Re-importable visual project model', content: projectJson },
  ];
}
