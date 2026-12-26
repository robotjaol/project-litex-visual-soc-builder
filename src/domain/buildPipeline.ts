import { TANG_NANO_9K_PROFILE, computeRpllApprox } from './tangNano9k';
import { estimateProjectResources } from './resources';
import { buildMemoryRegions, validateProject } from './validation';
import type { BuildStageId, BuildStageState, SocProject } from './types';

export function createInitialBuildStages(): BuildStageState[] {
  return [
    {
      id: 'litex_config',
      order: 1,
      name: 'LiteX Configuration',
      toolLabel: 'litex.soc.integration',
      description: 'Validates the SoC graph, bus topology, memory map, IRQs, and generates soc.py / CSR definitions.',
      inputs: ['Visual SoC Model', 'Tang Nano 9K Profile', 'Pin Constraints'],
      outputs: ['soc.py', 'csr.csv', 'memory_map.json'],
      dependsOn: [],
      status: 'idle',
      durationMs: 0,
      logs: [],
      artifacts: [],
    },
    {
      id: 'hdl_gen',
      order: 2,
      name: 'HDL Generation',
      toolLabel: 'Migen / LiteX Gateware',
      description: 'Elaborates Python SoC description into synthesizable Verilog RTL and BIOS initialization ROM.',
      inputs: ['soc.py', 'platform_tangnano9k.py'],
      outputs: ['sipeed_tang_nano_9k.v', 'mem.init', 'top.v'],
      dependsOn: ['litex_config'],
      status: 'idle',
      durationMs: 0,
      logs: [],
      artifacts: [],
    },
    {
      id: 'yosys_synth',
      order: 3,
      name: 'RTL Synthesis',
      toolLabel: 'yosys (synth_gowin)',
      description: 'Simulates mapping Verilog RTL into Gowin LUT4, DFF, BSRAM, and MULTALU primitives.',
      inputs: ['sipeed_tang_nano_9k.v', 'mem.init'],
      outputs: ['tangnano9k.json', 'synth_report.txt'],
      dependsOn: ['hdl_gen'],
      status: 'idle',
      durationMs: 0,
      logs: [],
      artifacts: [],
    },
    {
      id: 'nextpnr_pnr',
      order: 4,
      name: 'Place & Route',
      toolLabel: 'nextpnr-gowin',
      description: 'Simulates placement, routing, pin constraint checks, and static timing estimation for GW1NR-9C.',
      inputs: ['tangnano9k.json', 'tangnano9k.cst'],
      outputs: ['pnr.json', 'timing_estimate.txt'],
      dependsOn: ['yosys_synth'],
      status: 'idle',
      durationMs: 0,
      logs: [],
      artifacts: [],
    },
    {
      id: 'apicula_pack',
      order: 5,
      name: 'Bitstream Generation',
      toolLabel: 'gowin_pack (Apicula)',
      description: 'Simulates packing routed JSON netlist into a Gowin `.fs` configuration bitstream.',
      inputs: ['pnr.json'],
      outputs: ['tangnano9k.fs'],
      dependsOn: ['nextpnr_pnr'],
      status: 'idle',
      durationMs: 0,
      logs: [],
      artifacts: [],
    },
    {
      id: 'openfpgaloader',
      order: 6,
      name: 'Device Programming',
      toolLabel: 'openFPGALoader',
      description: 'Simulates flashing bitstream over USB-JTAG (SRAM volatile load or SPI flash command preview).',
      inputs: ['tangnano9k.fs'],
      outputs: ['programming_command.sh'],
      dependsOn: ['apicula_pack'],
      status: 'idle',
      durationMs: 0,
      logs: [],
      artifacts: [],
    },
  ];
}

export function simulateBuildStage(
  stageId: BuildStageId,
  project: SocProject
): Pick<BuildStageState, 'status' | 'durationMs' | 'logs' | 'artifacts'> {
  const issues = validateProject(project);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const resources = estimateProjectResources(project);
  const regions = buildMemoryRegions(project);
  const cpu = project.blocks.find((b) => b.category === 'cpu');
  const crg = project.blocks.find((b) => b.kind === 'clock_gen');
  const sysMhz = Number(crg?.params.outputMhz ?? project.primaryClockMhz ?? 27);
  const inMhz = Number(crg?.params.inputMhz ?? 27);
  const pll = computeRpllApprox(inMhz, sysMhz);

  switch (stageId) {
    case 'litex_config': {
      const hasBlocking = errors.length > 0;
      return {
        status: hasBlocking ? 'failed' : warnings.length > 0 ? 'warning' : 'passed',
        durationMs: 420,
        artifacts: hasBlocking ? [] : ['soc.py', 'platform_tangnano9k.py', 'memory_map.json'],
        logs: [
          `[SIMULATED] Checking SoC model: ${project.name}`,
          `[SIMULATED] Target device: ${TANG_NANO_9K_PROFILE.fpgaPart} (${TANG_NANO_9K_PROFILE.package})`,
          `[SIMULATED] Blocks: ${project.blocks.filter((b) => b.kind !== 'subsystem_group').length} hardware modules, ${project.connections.length} nets`,
          `[SIMULATED] Memory-mapped regions: ${regions.length}`,
          `[SIMULATED] Validation result: ${errors.length} error(s), ${warnings.length} warning(s)`,
          ...(hasBlocking
            ? errors.slice(0, 5).map((e) => `[ERROR] ${e.title}: ${e.detail}`)
            : [`[SIMULATED] Generated deterministic LiteX configuration blueprint.`]),
        ],
      };
    }

    case 'hdl_gen': {
      const romKb = Math.round(Number(project.blocks.find((b) => b.kind === 'rom')?.sizeBytes ?? 0) / 1024);
      const sramKb = Math.round(Number(project.blocks.find((b) => b.kind === 'sram')?.sizeBytes ?? 0) / 1024);
      return {
        status: 'passed',
        durationMs: 680,
        artifacts: ['top.v', 'sipeed_tang_nano_9k.v (simulated)', 'mem.init (simulated)'],
        logs: [
          `[SIMULATED] Elaborating CPU core: ${cpu ? `${cpu.name} (${cpu.params.isaExtensions}, ${cpu.params.variant})` : 'None'}`,
          `[SIMULATED] Wiring Wishbone B4 interconnect & CSR decoders (${regions.filter((r) => r.memoryType === 'csr').length} peripheral banks)`,
          `[SIMULATED] Initializing integrated memories: ROM ${romKb} KB, SRAM ${sramKb} KB`,
          `[SIMULATED] Clock setup: ${inMhz} MHz -> ${sysMhz} MHz ${crg?.params.usePll ? `(rPLL approx IDIV=${pll.idiv}, FBDIV=${pll.fbdiv}, actual ${pll.actualMhz} MHz)` : '(direct oscillator)'}`,
          `[SIMULATED] Emitted conceptual gateware netlist & integration wrapper top.v.`,
        ],
      };
    }

    case 'yosys_synth': {
      const overLut = resources.utilizationPct.lut > 100;
      const overBsram = resources.utilizationPct.bsram > 100;
      const highUtil = resources.utilizationPct.lut > 85 || resources.utilizationPct.bsram > 90;
      return {
        status: overLut || overBsram ? 'failed' : highUtil ? 'warning' : 'passed',
        durationMs: 920,
        artifacts: overLut || overBsram ? [] : ['tangnano9k.json (simulated)', 'synth_estimate.txt'],
        logs: [
          `[SIMULATED] Executing conceptual synth_gowin -family gw1n pass (NOT real Yosys)`,
          `[SIMULATED] Estimated LUT4:  ${resources.totalEffective.lut} / ${resources.capacity.lut} (${resources.utilizationPct.lut}%)`,
          `[SIMULATED] Estimated DFF:   ${resources.totalEffective.ff} / ${resources.capacity.ff} (${resources.utilizationPct.ff}%)`,
          `[SIMULATED] Estimated BSRAM: ${resources.totalEffective.bsram} / ${resources.capacity.bsram} (${resources.utilizationPct.bsram}%)`,
          `[SIMULATED] Estimated DSP:   ${resources.totalEffective.dsp} / ${resources.capacity.dsp} (${resources.utilizationPct.dsp}%)`,
          ...(overLut || overBsram
            ? [`[ERROR] Estimated device capacity exceeded. Reduce CPU features or BSRAM allocation.`]
            : highUtil
              ? [`[WARNING] Utilization exceeds 85%. Timing closure may require smaller variant or lower frequency.`]
              : [`[SIMULATED] Synthesis estimate fits comfortably within GW1NR-9C envelope.`]),
        ],
      };
    }

    case 'nextpnr_pnr': {
      const estFmax = Number(
        Math.max(22, 68 - resources.utilizationPct.lut * 0.34 - (cpu?.kind === 'vexriscv' ? 4 : 0)).toFixed(1)
      );
      const timingOk = estFmax >= sysMhz;
      const mappedPins = project.pinConstraints.filter((p) => p.pin && p.pin !== 'UNASSIGNED').length;
      return {
        status: timingOk ? 'passed' : 'warning',
        durationMs: 1120,
        artifacts: ['pnr.json (simulated)', 'tangnano9k.cst', 'timing_estimate.txt'],
        logs: [
          `[SIMULATED] Validating ${mappedPins} pin constraints from tangnano9k.cst`,
          `[SIMULATED] Note: Unconfirmed reference pins should be checked against PCB schematic.`,
          `[SIMULATED] Heuristic critical-path estimate: Fmax ≈ ${estFmax} MHz (target: ${sysMhz} MHz)`,
          timingOk
            ? `[SIMULATED] Timing margin positive (+${(estFmax - sysMhz).toFixed(1)} MHz heuristic slack).`
            : `[WARNING] Estimated Fmax (${estFmax} MHz) is below target (${sysMhz} MHz). Consider lowering sys_clk.`,
        ],
      };
    }

    case 'apicula_pack': {
      return {
        status: 'passed',
        durationMs: 560,
        artifacts: ['tangnano9k.fs (simulated placeholder)'],
        logs: [
          `[SIMULATED] Packing GW1NR-9C routing graph with Project Apicula model (NOT real gowin_pack)`,
          `[SIMULATED] Bitstream format: Gowin ASCII fusemap (.fs) for GW1NR-LV9QN88PC6/I5`,
          `[SIMULATED] Estimated bitstream size: ~3.1 MB (reference GW1NR-9C .fs size)`,
          `[SIMULATED] Export project bundle and run build.py locally for a real hardware bitstream.`,
        ],
      };
    }

    case 'openfpgaloader': {
      return {
        status: 'passed',
        durationMs: 380,
        artifacts: ['programming_command.sh'],
        logs: [
          `[SIMULATED] Prepared programmer command for Tang Nano 9K USB-JTAG:`,
          `  Volatile SRAM load: openFPGALoader -b tangnano9k build/tangnano9k.fs`,
          `  SPI Flash persist:  openFPGALoader -b tangnano9k -f build/tangnano9k.fs`,
          `[SIMULATED] No hardware device was accessed (browser-only simulation).`,
        ],
      };
    }
  }
}
