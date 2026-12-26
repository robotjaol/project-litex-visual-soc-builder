import { TANG_NANO_9K_PROFILE } from './tangNano9k';
import type { BlockResourceRow, ResourceSummary, ResourceUsage, SocBlockConfig, SocProject } from './types';

function emptyUsage(): ResourceUsage {
  return { lut: 0, ff: 0, bsram: 0, dsp: 0, io: 0 };
}

/**
 * Deterministic architectural resource estimator for Gowin GW1NR-9C.
 * Estimates are clearly labeled as engineering approximations derived from typical
 * LiteX + Yosys/nextpnr-gowin footprints — not actual synthesis results.
 */
export function estimateBlockResources(block: SocBlockConfig): { usage: ResourceUsage; notes: string } {
  const p = block.params;
  switch (block.kind) {
    case 'vexriscv': {
      const variant = String(p.variant ?? 'minimal');
      const mulDiv = Boolean(p.mulDiv);
      const compressed = Boolean(p.compressed);
      const debug = Boolean(p.debugSupport);
      const icache = Number(p.icacheBytes ?? 0);
      const dcache = Number(p.dcacheBytes ?? 0);
      let lut = variant === 'minimal' ? 1480 : variant === 'standard' ? 2350 : 3250;
      let ff = variant === 'minimal' ? 920 : variant === 'standard' ? 1450 : 2050;
      let bsram = 0;
      let dsp = 0;
      if (mulDiv) {
        lut += 380;
        ff += 140;
        dsp += 4;
      }
      if (compressed) {
        lut += 290;
        ff += 65;
      }
      if (debug) {
        lut += 420;
        ff += 290;
      }
      if (icache > 0) {
        bsram += Math.max(1, Math.ceil(icache / 2048));
        lut += 160;
      }
      if (dcache > 0) {
        bsram += Math.max(1, Math.ceil(dcache / 2048));
        lut += 210;
      }
      return {
        usage: { lut, ff, bsram, dsp, io: 0 },
        notes: `VexRiscv ${variant}${mulDiv ? '+M' : ''}${compressed ? '+C' : ''}${debug ? '+DBG' : ''} heuristic`,
      };
    }
    case 'picorv32': {
      const variant = String(p.variant ?? 'minimal');
      const mulDiv = Boolean(p.mulDiv);
      const compressed = Boolean(p.compressed);
      let lut = variant === 'minimal' ? 980 : variant === 'standard' ? 1420 : 1860;
      let ff = variant === 'minimal' ? 620 : variant === 'standard' ? 860 : 1120;
      let dsp = 0;
      if (mulDiv) {
        lut += 340;
        ff += 110;
        dsp += 2;
      }
      if (compressed) {
        lut += 240;
        ff += 50;
      }
      return {
        usage: { lut, ff, bsram: 0, dsp, io: 0 },
        notes: `PicoRV32 ${variant}${mulDiv ? '+M' : ''}${compressed ? '+C' : ''} heuristic`,
      };
    }
    case 'wishbone_interconnect':
      return {
        usage: { lut: 360, ff: 110, bsram: 0, dsp: 0, io: 0 },
        notes: 'Shared Wishbone B4 arbiter + CSR decoder',
      };
    case 'axi_lite_bridge':
      return {
        usage: { lut: 210, ff: 95, bsram: 0, dsp: 0, io: 0 },
        notes: 'Wishbone to AXI4-Lite adapter logic',
      };
    case 'rom': {
      const bytes = Math.max(1024, Number(block.sizeBytes ?? 16384));
      const bsram = Math.max(1, Math.ceil(bytes / 2048));
      return {
        usage: { lut: 48, ff: 16, bsram, dsp: 0, io: 0 },
        notes: `${Math.round(bytes / 1024)} KB ROM (~${bsram} × 18Kb BSRAM tile)`,
      };
    }
    case 'sram': {
      const bytes = Math.max(1024, Number(block.sizeBytes ?? 16384));
      const bsram = Math.max(1, Math.ceil(bytes / 2048));
      return {
        usage: { lut: 64, ff: 24, bsram, dsp: 0, io: 0 },
        notes: `${Math.round(bytes / 1024)} KB SRAM (~${bsram} × 18Kb BSRAM tile)`,
      };
    }
    case 'sdram_ctrl':
      return {
        usage: { lut: 480, ff: 340, bsram: 1, dsp: 0, io: 12 },
        notes: 'Conceptual HyperRAM/PSRAM controller overhead',
      };
    case 'uart': {
      const fifo = Math.max(4, Number(p.rxFifoDepth ?? 16)) + Math.max(4, Number(p.txFifoDepth ?? 16));
      return {
        usage: { lut: 165 + Math.round(fifo * 1.1), ff: 120 + Math.round(fifo * 0.8), bsram: 0, dsp: 0, io: 2 },
        notes: `UART + ${p.rxFifoDepth ?? 16}/${p.txFifoDepth ?? 16} FIFO`,
      };
    }
    case 'gpio': {
      const width = Math.max(1, Number(p.width ?? 4));
      return {
        usage: { lut: 18 + width * 5, ff: 12 + width * 3, bsram: 0, dsp: 0, io: width },
        notes: `${width}-bit GPIO CSR block`,
      };
    }
    case 'timer':
      return {
        usage: { lut: 112, ff: 98, bsram: 0, dsp: 0, io: 0 },
        notes: '32-bit countdown Timer0',
      };
    case 'spi':
      return {
        usage: { lut: 175, ff: 132, bsram: 0, dsp: 0, io: 4 },
        notes: 'SPI master controller',
      };
    case 'i2c':
      return {
        usage: { lut: 68, ff: 42, bsram: 0, dsp: 0, io: 2 },
        notes: 'Bit-bang I2C CSR controller',
      };
    case 'irq_ctrl':
      return {
        usage: { lut: 54, ff: 32, bsram: 0, dsp: 0, io: 0 },
        notes: 'IRQ mask/pending aggregation',
      };
    case 'debug_jtag':
      return {
        usage: { lut: 260, ff: 190, bsram: 0, dsp: 0, io: 0 },
        notes: `${String(p.bridgeType ?? 'uartbone')} debug bridge`,
      };
    case 'clock_gen':
      return {
        usage: { lut: 12, ff: 8, bsram: 0, dsp: 0, io: 1 },
        notes: p.usePll ? 'Gowin rPLL + global buffer' : 'Direct 27 MHz oscillator input',
      };
    case 'reset_ctrl':
      return {
        usage: { lut: 26, ff: 20, bsram: 0, dsp: 0, io: 1 },
        notes: 'AsyncResetSynchronizer + POR counter',
      };
    case 'pin_interface':
    case 'subsystem_group':
    default:
      return {
        usage: emptyUsage(),
        notes: block.kind === 'subsystem_group' ? 'Visual hierarchy container (0 logic)' : 'Package pad boundary',
      };
  }
}

export function estimateProjectResources(project: SocProject): ResourceSummary {
  const rows: BlockResourceRow[] = [];
  const totalEstimated = emptyUsage();
  const totalEffective = emptyUsage();

  for (const block of project.blocks) {
    if (block.kind === 'subsystem_group') continue;
    const { usage: estimated, notes } = estimateBlockResources(block);
    const ov = block.resourceOverride;
    const effective: ResourceUsage = {
      lut: ov?.lut ?? estimated.lut,
      ff: ov?.ff ?? estimated.ff,
      bsram: ov?.bsram ?? estimated.bsram,
      dsp: ov?.dsp ?? estimated.dsp,
      io: ov?.io ?? estimated.io,
    };
    const isOverridden = Boolean(
      ov &&
        (ov.lut !== undefined ||
          ov.ff !== undefined ||
          ov.bsram !== undefined ||
          ov.dsp !== undefined ||
          ov.io !== undefined)
    );

    totalEstimated.lut += estimated.lut;
    totalEstimated.ff += estimated.ff;
    totalEstimated.bsram += estimated.bsram;
    totalEstimated.dsp += estimated.dsp;
    totalEstimated.io += estimated.io;

    totalEffective.lut += effective.lut;
    totalEffective.ff += effective.ff;
    totalEffective.bsram += effective.bsram;
    totalEffective.dsp += effective.dsp;
    totalEffective.io += effective.io;

    rows.push({
      blockId: block.id,
      name: block.name,
      kind: block.kind,
      category: block.category,
      estimated,
      override: ov,
      effective,
      synthesis: block.synthesisResult,
      isOverridden,
      notes,
    });
  }

  // If user mapped pins directly, reflect exact mapped pin count on IO total if higher
  const assignedPins = project.pinConstraints.filter((pc) => pc.pin && pc.pin !== 'UNASSIGNED').length;
  if (assignedPins > 0) {
    totalEffective.io = Math.max(assignedPins, totalEffective.io);
  }

  const capacity = TANG_NANO_9K_PROFILE.capacity;
  const utilizationPct = {
    lut: Number(((totalEffective.lut / capacity.lut) * 100).toFixed(1)),
    ff: Number(((totalEffective.ff / capacity.ff) * 100).toFixed(1)),
    bsram: Number(((totalEffective.bsram / capacity.bsram) * 100).toFixed(1)),
    dsp: Number(((totalEffective.dsp / capacity.dsp) * 100).toFixed(1)),
    io: Number(((totalEffective.io / capacity.io) * 100).toFixed(1)),
  };

  const warnings: string[] = [];
  if (utilizationPct.lut > 85) {
    warnings.push(`Estimated LUT utilization (${utilizationPct.lut}%) is high; nextpnr-gowin routing congestion is likely.`);
  }
  if (utilizationPct.bsram > 90) {
    warnings.push(`Estimated BSRAM utilization (${utilizationPct.bsram}%) leaves minimal headroom for caches or FIFOs.`);
  }
  if (utilizationPct.ff > 85) {
    warnings.push(`Estimated Flip-Flop utilization (${utilizationPct.ff}%) is approaching device capacity.`);
  }

  return {
    rows,
    totalEstimated,
    totalEffective,
    capacity,
    utilizationPct,
    warnings,
  };
}

/**
 * Computes comparison metrics for PicoRV32 vs VexRiscv side-by-side configuration workspace.
 */
export function compareRiscvCores(config: {
  variant: 'minimal' | 'standard' | 'full';
  mulDiv: boolean;
  compressed: boolean;
  debugSupport: boolean;
  icacheBytes: number;
  dcacheBytes: number;
}): { picorv32: ResourceUsage; vexriscv: ResourceUsage } {
  const mk = (kind: 'picorv32' | 'vexriscv'): SocBlockConfig => ({
    id: kind,
    kind,
    category: 'cpu',
    name: kind,
    description: '',
    position: { x: 0, y: 0 },
    ports: [],
    params: {
      variant: config.variant,
      mulDiv: config.mulDiv,
      compressed: config.compressed,
      debugSupport: config.debugSupport,
      icacheBytes: config.icacheBytes,
      dcacheBytes: config.dcacheBytes,
    },
  });
  return {
    picorv32: estimateBlockResources(mk('picorv32')).usage,
    vexriscv: estimateBlockResources(mk('vexriscv')).usage,
  };
}
