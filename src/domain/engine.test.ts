import test from 'node:test';
import assert from 'node:assert/strict';
import { createTangNano9kVexRiscvPreset, createTangNano9kPicoRV32Preset } from './presets';
import { buildMemoryRegions, validateProject } from './validation';
import { estimateProjectResources, compareRiscvCores } from './resources';
import { generateProjectFiles } from './codegen';
import { simulateBuildStage } from './buildPipeline';

test('default VexRiscv preset passes build-readiness with zero errors', () => {
  const project = createTangNano9kVexRiscvPreset();
  const issues = validateProject(project);
  const errors = issues.filter((i) => i.severity === 'error');
  assert.equal(errors.length, 0, `Expected 0 errors, got: ${errors.map((e) => e.title).join(', ')}`);
});

test('PicoRV32 compact preset has lower LUT estimate than VexRiscv minimal', () => {
  const vex = estimateProjectResources(createTangNano9kVexRiscvPreset());
  const pico = estimateProjectResources(createTangNano9kPicoRV32Preset());
  assert.ok(pico.totalEffective.lut < vex.totalEffective.lut);
});

test('memory overlap detection catches conflicting base addresses', () => {
  const project = createTangNano9kVexRiscvPreset();
  const gpio = project.blocks.find((b) => b.id === 'gpio_leds')!;
  const uart = project.blocks.find((b) => b.id === 'uart_0')!;
  gpio.baseAddress = uart.baseAddress;

  const regions = buildMemoryRegions(project);
  const uartRegion = regions.find((r) => r.blockId === 'uart_0')!;
  assert.ok(uartRegion.overlapsWith.includes(gpio.name));

  const issues = validateProject(project);
  assert.ok(issues.some((i) => i.severity === 'error' && i.category === 'memory'));
});

test('pin conflict detection reports duplicate QFN88 pin assignment', () => {
  const project = createTangNano9kVexRiscvPreset();
  project.pinConstraints[1].pin = project.pinConstraints[0].pin;
  const issues = validateProject(project);
  assert.ok(issues.some((i) => i.severity === 'error' && i.title.includes('Pin conflict')));
});

test('code generator dynamically reflects project mutations', () => {
  const project = createTangNano9kVexRiscvPreset();
  const uart = project.blocks.find((b) => b.id === 'uart_0')!;
  uart.params.baudRate = 921600;
  const rom = project.blocks.find((b) => b.id === 'mem_rom')!;
  rom.sizeBytes = 24 * 1024;

  const files = generateProjectFiles(project);
  const socPy = files.find((f) => f.path === 'soc.py')!.content;
  const memHeader = files.find((f) => f.path === 'memory_map.h')!.content;

  assert.ok(socPy.includes('uart_baudrate=921600'));
  assert.ok(socPy.includes(`integrated_rom_size=${24 * 1024}`));
  assert.ok(memHeader.includes('921600'));
});

test('compareRiscvCores calculates M and C extension resource delta', () => {
  const base = compareRiscvCores({
    variant: 'minimal',
    mulDiv: false,
    compressed: false,
    debugSupport: false,
    icacheBytes: 0,
    dcacheBytes: 0,
  });
  const extended = compareRiscvCores({
    variant: 'minimal',
    mulDiv: true,
    compressed: true,
    debugSupport: false,
    icacheBytes: 0,
    dcacheBytes: 0,
  });
  assert.ok(extended.vexriscv.lut > base.vexriscv.lut);
  assert.ok(extended.picorv32.dsp > base.picorv32.dsp);
});

test('simulated build pipeline blocks litex_config when CPU is missing', () => {
  const project = createTangNano9kVexRiscvPreset();
  project.blocks = project.blocks.filter((b) => b.category !== 'cpu');
  const result = simulateBuildStage('litex_config', project);
  assert.equal(result.status, 'failed');
  assert.ok(result.logs.some((l) => l.includes('Missing RISC-V processor core')));
});
