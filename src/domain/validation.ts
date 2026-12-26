import { TANG_NANO_9K_PIN_REFS, TANG_NANO_9K_PROFILE, computeRpllApprox } from './tangNano9k';
import type { MemoryRegion, SocProject, ValidationIssue } from './types';
import { formatHex } from '../lib/utils';

export function buildMemoryRegions(project: SocProject): MemoryRegion[] {
  const mapped = project.blocks
    .filter(
      (b) =>
        b.baseAddress !== undefined &&
        b.sizeBytes !== undefined &&
        b.sizeBytes > 0 &&
        b.memoryType !== undefined
    )
    .map((b) => {
      const baseAddress = (b.baseAddress as number) >>> 0;
      const sizeBytes = Math.max(4, Math.floor(b.sizeBytes as number));
      const endAddress = baseAddress + sizeBytes;
      const aligned = baseAddress % Math.min(sizeBytes, 0x800) === 0 && baseAddress % 4 === 0;
      return {
        blockId: b.id,
        name: b.name,
        kind: b.kind,
        memoryType: b.memoryType!,
        baseAddress,
        endAddress,
        sizeBytes,
        aligned,
        overlapsWith: [] as string[],
        irqNumber: b.irqNumber,
      };
    })
    .sort((a, b) => a.baseAddress - b.baseAddress);

  for (let i = 0; i < mapped.length; i++) {
    for (let j = i + 1; j < mapped.length; j++) {
      const a = mapped[i];
      const b = mapped[j];
      if (a.baseAddress < b.endAddress && b.baseAddress < a.endAddress) {
        a.overlapsWith.push(b.name);
        b.overlapsWith.push(a.name);
      }
    }
  }

  return mapped;
}

export function validateProject(project: SocProject): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // 1. CPU presence & configuration
  const cpus = project.blocks.filter((b) => b.category === 'cpu');
  if (cpus.length === 0) {
    issues.push({
      id: 'cpu-missing',
      severity: 'error',
      category: 'cpu',
      title: 'Missing RISC-V processor core',
      detail: 'Add either a VexRiscv or PicoRV32 processor block to generate a runnable LiteX SoC.',
      suggestedFix: 'Drag VexRiscv Core or PicoRV32 Core from the Component Library onto the canvas.',
    });
  } else if (cpus.length > 1) {
    issues.push({
      id: 'cpu-multiple',
      severity: 'warning',
      category: 'cpu',
      title: `Multiple CPU cores detected (${cpus.length})`,
      detail: 'Standard LiteX Tang Nano 9K builds target a single CPU core; multi-core SMP exceeds GW1NR-9C LUT/BSRAM budgets.',
      blockId: cpus[1].id,
      suggestedFix: 'Remove extra CPU blocks or keep a single active processor.',
    });
  } else {
    const cpu = cpus[0];
    const hasResetAddr = typeof cpu.params.resetAddress === 'string' && cpu.params.resetAddress.trim().length > 0;
    if (!hasResetAddr) {
      issues.push({
        id: `cpu-rst-addr-${cpu.id}`,
        severity: 'error',
        category: 'params',
        title: 'CPU reset address missing',
        detail: `${cpu.name} has no configured reset vector address.`,
        blockId: cpu.id,
        suggestedFix: 'Set resetAddress to 0x00000000 (Boot ROM base).',
      });
    }
    if (cpu.kind === 'picorv32' && cpu.params.variant === 'full') {
      issues.push({
        id: `cpu-pico-full-${cpu.id}`,
        severity: 'warning',
        category: 'cpu',
        title: 'PicoRV32 full variant is tight on GW1NR-9C',
        detail: 'Enabling full features with caches or multiplier may push total utilization close to 8,640 LUTs.',
        blockId: cpu.id,
        suggestedFix: 'Switch to minimal or standard variant for reliable place-and-route closure.',
      });
    }
    if (cpu.kind === 'vexriscv' && cpu.params.debugSupport && !project.blocks.some((b) => b.kind === 'debug_jtag')) {
      issues.push({
        id: `cpu-dbg-missing-${cpu.id}`,
        severity: 'warning',
        category: 'params',
        title: 'Debug enabled without debug bridge',
        detail: `${cpu.name} has debugSupport enabled, but no JTAG / UART-bone debug bridge is present.`,
        blockId: cpu.id,
        suggestedFix: 'Add a Debug Bridge block or disable debugSupport in the CPU inspector.',
      });
    }
  }

  // 2. Bus interconnect & connection checks
  const buses = project.blocks.filter((b) => b.kind === 'wishbone_interconnect');
  if (buses.length === 0) {
    issues.push({
      id: 'bus-missing',
      severity: 'error',
      category: 'bus',
      title: 'Missing Wishbone interconnect',
      detail: 'LiteX requires a primary system interconnect to decode memory and CSR peripheral addresses.',
      suggestedFix: 'Add a Wishbone Interconnect block and wire CPU, memories, and peripherals.',
    });
  } else {
    const cpu = cpus[0];
    if (cpu) {
      const cpuConnectedToBus = project.connections.some(
        (c) =>
          (c.source === cpu.id && buses.some((b) => b.id === c.target)) ||
          (c.target === cpu.id && buses.some((b) => b.id === c.source))
      );
      if (!cpuConnectedToBus) {
        issues.push({
          id: 'cpu-bus-disconnected',
          severity: 'error',
          category: 'bus',
          title: 'CPU is not connected to system bus',
          detail: `${cpu.name} has no instruction, data, or Wishbone connection to the interconnect.`,
          blockId: cpu.id,
          suggestedFix: 'Connect CPU bus output port to Wishbone Interconnect.',
        });
      }
    }

    // Check peripherals/memories wired to a bus or bridge
    const bridges = project.blocks.filter((b) => b.kind === 'axi_lite_bridge');
    const busIds = new Set([...buses.map((b) => b.id), ...bridges.map((b) => b.id)]);
    for (const block of project.blocks) {
      if (block.category === 'memory' || (block.category === 'peripheral' && block.kind !== 'irq_ctrl')) {
        const connected = project.connections.some(
          (c) => (busIds.has(c.source) && c.target === block.id) || (busIds.has(c.target) && c.source === block.id)
        );
        if (!connected) {
          issues.push({
            id: `unwired-${block.id}`,
            severity: 'warning',
            category: 'bus',
            title: `${block.name} is disconnected from bus`,
            detail: `No Wishbone or AXI-Lite connection links ${block.name} to the interconnect.`,
            blockId: block.id,
            suggestedFix: 'Draw a connection from Wishbone Interconnect (mem/csr) to this block.',
          });
        }
      }
    }
  }

  // Check AXI-Lite usage on PicoRV32 note
  const hasAxiBridge = project.blocks.some((b) => b.kind === 'axi_lite_bridge');
  if (hasAxiBridge) {
    issues.push({
      id: 'axi-bridge-note',
      severity: 'info',
      category: 'bus',
      title: 'AXI4-Lite bridge uses extra logic resources',
      detail: 'LiteX natively uses Wishbone B4; the Wishbone-to-AXI-Lite adapter adds routing LUTs on GW1NR-9C.',
    });
  }

  // 3. Memory map checks (ROM, SRAM, alignment, overlap)
  const regions = buildMemoryRegions(project);
  const hasRom = regions.some((r) => r.memoryType === 'rom');
  const hasSram = regions.some((r) => r.memoryType === 'sram');
  if (!hasRom) {
    issues.push({
      id: 'mem-rom-missing',
      severity: 'error',
      category: 'memory',
      title: 'No Boot ROM configured',
      detail: 'Without a Boot ROM region, the CPU has no initial instruction store after reset.',
      suggestedFix: 'Add a Boot ROM block at 0x00000000.',
    });
  }
  if (!hasSram) {
    issues.push({
      id: 'mem-sram-missing',
      severity: 'error',
      category: 'memory',
      title: 'No Internal SRAM configured',
      detail: 'A minimum 8 KB–16 KB internal SRAM region is required for stack and BIOS runtime variables.',
      suggestedFix: 'Add an Internal SRAM block at 0x10000000.',
    });
  }

  for (const r of regions) {
    if (!r.aligned) {
      issues.push({
        id: `mem-align-${r.blockId}`,
        severity: 'warning',
        category: 'memory',
        title: `Unaligned base address on ${r.name}`,
        detail: `${formatHex(r.baseAddress)} is not naturally aligned to its region size / 2 KB CSR page boundary.`,
        blockId: r.blockId,
        suggestedFix: 'Align base address to a power-of-two boundary (e.g. 0xF0001000, 0x10000000).',
      });
    }
    if (r.overlapsWith.length > 0) {
      issues.push({
        id: `mem-overlap-${r.blockId}`,
        severity: 'error',
        category: 'memory',
        title: `Memory overlap on ${r.name}`,
        detail: `Range ${formatHex(r.baseAddress)}–${formatHex(r.endAddress - 1)} overlaps with: ${r.overlapsWith.join(', ')}.`,
        blockId: r.blockId,
        suggestedFix: 'Adjust base address or size in the Memory Map view or Property Inspector.',
      });
    }
  }

  // BSRAM capacity check on internal ROM + SRAM
  const internalKb = regions
    .filter((r) => r.memoryType === 'rom' || r.memoryType === 'sram')
    .reduce((sum, r) => sum + r.sizeBytes / 1024, 0);
  if (internalKb > 52) {
    issues.push({
      id: 'mem-bsram-budget',
      severity: 'error',
      category: 'memory',
      title: `Internal ROM+SRAM (${internalKb.toFixed(0)} KB) exceeds GW1NR-9C BSRAM`,
      detail: 'GW1NR-9C provides 26 × 18 Kbit BSRAM blocks (~58.5 KB raw, ~48–52 KB practical after CPU/FIFO tiles).',
      suggestedFix: 'Reduce Boot ROM / SRAM sizes to fit comfortably within 40–48 KB total.',
    });
  }

  // Check SDRAM/PSRAM warning
  for (const b of project.blocks.filter((bl) => bl.kind === 'sdram_ctrl')) {
    issues.push({
      id: `psram-verify-${b.id}`,
      severity: 'warning',
      category: 'peripheral',
      title: `${b.name} requires board-specific PSRAM IP verification`,
      detail: 'Tang Nano 9K embeds 64 Mbit PSRAM (HyperRAM-like), not discrete SDRAM. Confirm controller compatibility before hardware builds.',
      blockId: b.id,
      suggestedFix: 'Verify GW1NR-9C PSRAM timing constraints or keep execution in internal BSRAM.',
    });
  }

  // 4. Duplicate IRQ check
  const irqMap = new Map<number, string[]>();
  for (const b of project.blocks) {
    if (b.irqNumber !== undefined) {
      const list = irqMap.get(b.irqNumber) ?? [];
      list.push(b.name);
      irqMap.set(b.irqNumber, list);
    }
  }
  for (const [irq, names] of irqMap.entries()) {
    if (names.length > 1) {
      issues.push({
        id: `irq-conflict-${irq}`,
        severity: 'error',
        category: 'peripheral',
        title: `Duplicate IRQ assignment: IRQ ${irq}`,
        detail: `Shared by ${names.join(' and ')}. Each LiteX peripheral event requires a unique interrupt index.`,
        suggestedFix: 'Reassign one peripheral to an unused IRQ index.',
      });
    }
  }

  // 5. Clock & Reset validation
  const crg = project.blocks.find((b) => b.kind === 'clock_gen');
  if (!crg) {
    issues.push({
      id: 'clk-missing',
      severity: 'error',
      category: 'clock',
      title: 'Missing Clock Generator (CRG)',
      detail: 'Define a CRG block referencing the 27 MHz Tang Nano 9K crystal oscillator.',
      suggestedFix: 'Add CRG / rPLL Clock Gen from the Component Library.',
    });
  } else {
    const outMhz = Number(crg.params.outputMhz ?? 27);
    const usePll = Boolean(crg.params.usePll);
    if (outMhz > 72) {
      issues.push({
        id: 'clk-high-freq',
        severity: 'warning',
        category: 'clock',
        title: `Target sys_clk (${outMhz} MHz) may fail timing on GW1NR-9C`,
        detail: 'Typical VexRiscv/PicoRV32 LiteX builds on GW1NR-9C close timing reliably around 27–54 MHz.',
        blockId: crg.id,
        suggestedFix: 'Lower sys_clk to 27 MHz or 40.5–54 MHz.',
      });
    }
    if (outMhz !== 27 && !usePll) {
      issues.push({
        id: 'clk-pll-disabled',
        severity: 'warning',
        category: 'clock',
        title: `sys_clk set to ${outMhz} MHz with rPLL bypassed`,
        detail: 'Tang Nano 9K provides a 27 MHz crystal. Generating a different frequency requires enabling the Gowin rPLL.',
        blockId: crg.id,
        suggestedFix: 'Enable "Use Gowin rPLL" in the CRG inspector or set outputMhz to 27.',
      });
    }
    if (usePll) {
      const pll = computeRpllApprox(Number(crg.params.inputMhz ?? 27), outMhz);
      if (!pll.withinSpec) {
        issues.push({
          id: 'clk-pll-spec',
          severity: 'warning',
          category: 'clock',
          title: 'rPLL divider solution outside recommended VCO window',
          detail: `Computed VCO ${pll.vcoMhz} MHz (recommended 400–1200 MHz for GW1N rPLL). Verify with gowin_pll tool.`,
          blockId: crg.id,
        });
      }
    }
  }

  // CDC detection across blocks
  const usedDomains = new Set(
    project.blocks.map((b) => b.clockDomain).filter((d): d is string => Boolean(d))
  );
  if (usedDomains.size > 1) {
    issues.push({
      id: 'clk-cdc-warning',
      severity: 'warning',
      category: 'clock',
      title: `Multiple clock domains detected (${Array.from(usedDomains).join(', ')})`,
      detail: 'Ensure asynchronous FIFOs or 2-FF synchronizers exist on any bus/control path crossing clock domains.',
      suggestedFix: 'Keep peripherals in the primary sys domain unless CDC logic is intentionally added.',
    });
  }

  if (!project.blocks.some((b) => b.kind === 'reset_ctrl')) {
    issues.push({
      id: 'rst-missing',
      severity: 'warning',
      category: 'clock',
      title: 'No dedicated Reset Controller block',
      detail: 'Best practice is to synchronize external active-low button reset into sys_rst.',
      suggestedFix: 'Add a Reset Controller block connected to the CRG clock.',
    });
  }

  // 6. Pin constraint validation
  const pinUsage = new Map<string, string[]>();
  let unverifiedCount = 0;
  for (const pc of project.pinConstraints) {
    if (!pc.pin || pc.pin === 'UNASSIGNED') {
      issues.push({
        id: `pin-unassigned-${pc.id}`,
        severity: 'error',
        category: 'pins',
        title: `Unmapped FPGA signal: ${pc.signalName}`,
        detail: `Signal belongs to ${pc.blockId} but has no assigned Gowin QFN88 pin location.`,
        pinId: pc.id,
        suggestedFix: 'Assign a pin in the Board & Pins workspace.',
      });
      continue;
    }
    const list = pinUsage.get(pc.pin) ?? [];
    list.push(pc.signalName);
    pinUsage.set(pc.pin, list);

    if (pc.verification !== 'user-confirmed') {
      unverifiedCount += 1;
    }

    const ref = TANG_NANO_9K_PIN_REFS.find((r) => r.pin === pc.pin);
    if (ref && ref.ioStandard !== pc.ioStandard) {
      issues.push({
        id: `pin-iostd-${pc.id}`,
        severity: 'warning',
        category: 'pins',
        title: `I/O standard mismatch on pin ${pc.pin} (${pc.signalName})`,
        detail: `Assigned ${pc.ioStandard}, while reference profile lists ${ref.ioStandard} (Bank ${ref.bank}).`,
        pinId: pc.id,
        suggestedFix: `Update I/O standard to ${ref.ioStandard} or verify PCB bank rail.`,
      });
    }
  }

  for (const [pin, signals] of pinUsage.entries()) {
    if (signals.length > 1) {
      issues.push({
        id: `pin-conflict-${pin}`,
        severity: 'error',
        category: 'pins',
        title: `Pin conflict on QFN88 pin ${pin}`,
        detail: `Multiple signals mapped to the same physical pin: ${signals.join(', ')}.`,
        suggestedFix: 'Reassign conflicting signals to distinct package pins.',
      });
    }
  }

  if (project.pinConstraints.length > TANG_NANO_9K_PROFILE.capacity.io) {
    issues.push({
      id: 'pin-io-limit',
      severity: 'error',
      category: 'pins',
      title: 'Pin count exceeds package I/O capacity',
      detail: `${project.pinConstraints.length} signals exceed GW1NR-9C reference I/O limit (${TANG_NANO_9K_PROFILE.capacity.io}).`,
    });
  }

  if (unverifiedCount > 0) {
    issues.push({
      id: 'pins-unconfirmed-info',
      severity: 'info',
      category: 'pins',
      title: `${unverifiedCount} pin constraint${unverifiedCount === 1 ? '' : 's'} using reference / unverified data`,
      detail: 'Confirm exact pin assignments against your Sipeed Tang Nano 9K schematic before programming real hardware.',
      suggestedFix: 'Review and mark pins as User Confirmed in Board & Pins.',
    });
  }

  return issues;
}
