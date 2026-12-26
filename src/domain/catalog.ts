import type {
  BlockCategory,
  BlockKind,
  PortDef,
  RegisterEntry,
  SignalProtocol,
  SocBlockConfig,
} from './types';

export interface CatalogItem {
  kind: BlockKind;
  category: BlockCategory;
  name: string;
  shortLabel: string;
  description: string;
  litexClass: string;
  defaultPorts: PortDef[];
  defaultParams: Record<string, string | number | boolean>;
  defaultBaseAddress?: number;
  defaultSizeBytes?: number;
  memoryType?: 'rom' | 'sram' | 'psram' | 'csr' | 'sdram';
  defaultIrq?: number;
  defaultExternalSignals?: string[];
  tags: string[];
}

export const PROTOCOL_META: Record<
  SignalProtocol,
  { label: string; color: string; short: string; description: string }
> = {
  wishbone: {
    label: 'Wishbone B4',
    color: '#1d4ed8',
    short: 'WB',
    description: 'Primary 32-bit LiteX system interconnect (classic/pipelined).',
  },
  'axi-lite': {
    label: 'AXI4-Lite',
    color: '#4338ca',
    short: 'AXIL',
    description: 'Memory-mapped register bus via LiteX Wishbone-to-AXI-Lite adapter.',
  },
  ibus: {
    label: 'Instruction Bus',
    color: '#0369a1',
    short: 'IBUS',
    description: 'Dedicated CPU instruction fetch master port.',
  },
  dbus: {
    label: 'Data Bus',
    color: '#0f766e',
    short: 'DBUS',
    description: 'Dedicated CPU load/store data master port.',
  },
  clock: {
    label: 'Clock',
    color: '#b45309',
    short: 'CLK',
    description: 'Synchronous clock distribution net (global clock buffer).',
  },
  reset: {
    label: 'Reset',
    color: '#be123c',
    short: 'RST',
    description: 'Synchronous/asynchronous reset tree distribution.',
  },
  irq: {
    label: 'Interrupt',
    color: '#7e22ce',
    short: 'IRQ',
    description: 'Level-sensitive peripheral interrupt request line.',
  },
  io: {
    label: 'FPGA I/O',
    color: '#047857',
    short: 'IO',
    description: 'Top-level pad signal routed to package pins in CST.',
  },
  debug: {
    label: 'Debug',
    color: '#334155',
    short: 'DBG',
    description: 'JTAG / UART-bone debug bridge interface.',
  },
};

export const CATEGORY_META: Record<
  BlockCategory,
  { label: string; accent: string; softBg: string }
> = {
  cpu: {
    label: 'Processor',
    accent: '#1d4ed8',
    softBg: 'bg-blue-50 dark:bg-blue-950/50',
  },
  bus: {
    label: 'Interconnect',
    accent: '#4338ca',
    softBg: 'bg-indigo-50 dark:bg-indigo-950/50',
  },
  memory: {
    label: 'Memory',
    accent: '#047857',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/50',
  },
  peripheral: {
    label: 'Peripheral',
    accent: '#0f766e',
    softBg: 'bg-teal-50 dark:bg-teal-950/50',
  },
  clock: {
    label: 'Clock',
    accent: '#b45309',
    softBg: 'bg-amber-50 dark:bg-amber-950/50',
  },
  reset: {
    label: 'Reset',
    accent: '#be123c',
    softBg: 'bg-rose-50 dark:bg-rose-950/50',
  },
  io: {
    label: 'Board I/O',
    accent: '#334155',
    softBg: 'bg-slate-100 dark:bg-slate-800/70',
  },
  debug: {
    label: 'Debug',
    accent: '#475569',
    softBg: 'bg-slate-100 dark:bg-slate-800/70',
  },
  group: {
    label: 'Subsystem',
    accent: '#64748b',
    softBg: 'bg-slate-50/60 dark:bg-slate-900/40',
  },
};

export const PERIPHERAL_REGISTERS: Partial<Record<BlockKind, RegisterEntry[]>> = {
  uart: [
    { offset: 0x00, name: 'RXTX', access: 'RW', width: 8, description: 'Transmit write / receive read FIFO data register.' },
    { offset: 0x04, name: 'TXFULL', access: 'R', width: 1, description: 'High when TX FIFO cannot accept more bytes.' },
    { offset: 0x08, name: 'RXEMPTY', access: 'R', width: 1, description: 'High when RX FIFO has no unread bytes.' },
    { offset: 0x0c, name: 'EV_STATUS', access: 'R', width: 2, description: 'Raw interrupt status for TX/RX events.' },
    { offset: 0x10, name: 'EV_PENDING', access: 'RW', width: 2, description: 'Write-1-to-clear pending TX/RX events.' },
    { offset: 0x14, name: 'EV_ENABLE', access: 'RW', width: 2, description: 'Interrupt enable mask for TX/RX.' },
    { offset: 0x18, name: 'TXEMPTY', access: 'R', width: 1, description: 'High when TX FIFO is completely drained.' },
    { offset: 0x1c, name: 'RXFULL', access: 'R', width: 1, description: 'High when RX FIFO is full.' },
  ],
  gpio: [
    { offset: 0x00, name: 'OUT', access: 'RW', width: 8, description: 'Output pin register (active-low for Tang Nano LEDs).' },
    { offset: 0x04, name: 'OE', access: 'RW', width: 8, description: 'Output enable bitmask (1 = output, 0 = input).' },
    { offset: 0x08, name: 'IN', access: 'R', width: 8, description: 'Synchronized input pad sample register.' },
  ],
  timer: [
    { offset: 0x00, name: 'LOAD', access: 'RW', width: 32, description: 'One-shot countdown reload value in clock cycles.' },
    { offset: 0x04, name: 'RELOAD', access: 'RW', width: 32, description: 'Periodic auto-reload value when timer hits zero.' },
    { offset: 0x08, name: 'EN', access: 'RW', width: 1, description: 'Timer enable flag.' },
    { offset: 0x0c, name: 'UPDATE_VALUE', access: 'W', width: 1, description: 'Latch current counter into VALUE register.' },
    { offset: 0x10, name: 'VALUE', access: 'R', width: 32, description: 'Latched remaining cycle count.' },
    { offset: 0x14, name: 'EV_PENDING', access: 'RW', width: 1, description: 'Write-1-to-clear zero-crossing interrupt flag.' },
    { offset: 0x18, name: 'EV_ENABLE', access: 'RW', width: 1, description: 'Enable Timer0 IRQ output.' },
  ],
  spi: [
    { offset: 0x00, name: 'CONTROL', access: 'RW', width: 16, description: 'Start transfer and frame length bits.' },
    { offset: 0x04, name: 'STATUS', access: 'R', width: 1, description: 'Done flag for active SPI frame.' },
    { offset: 0x08, name: 'MOSI', access: 'RW', width: 32, description: 'Shift-out transmit data word.' },
    { offset: 0x0c, name: 'MISO', access: 'R', width: 32, description: 'Shift-in receive data word.' },
    { offset: 0x10, name: 'CS', access: 'RW', width: 4, description: 'Chip-select bitmask (manual/auto).' },
    { offset: 0x14, name: 'CLK_DIV', access: 'RW', width: 16, description: 'Serial clock divider from sys_clk.' },
  ],
  i2c: [
    { offset: 0x00, name: 'W', access: 'RW', width: 3, description: 'Bit-bang SDA, OE, SCL output control.' },
    { offset: 0x04, name: 'R', access: 'R', width: 1, description: 'Sampled SDA input level.' },
  ],
  irq_ctrl: [
    { offset: 0x00, name: 'MASK', access: 'RW', width: 32, description: 'Interrupt enable mask for lines 0..31.' },
    { offset: 0x04, name: 'PENDING', access: 'R', width: 32, description: 'Active masked interrupt lines routed to CPU.' },
  ],
};

export const COMPONENT_CATALOG: CatalogItem[] = [
  {
    kind: 'vexriscv',
    category: 'cpu',
    name: 'VexRiscv Core',
    shortLabel: 'VexRiscv',
    description: 'LiteX default 32-bit pipelined RISC-V core (SpinalHDL). Configurable minimal, standard, or full variants.',
    litexClass: 'litex.soc.cores.cpu.vexriscv.core.VexRiscv',
    defaultPorts: [
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'rst_in', label: 'rst', direction: 'input', protocol: 'reset', side: 'top' },
      { id: 'irq_in', label: 'irq', direction: 'input', protocol: 'irq', side: 'bottom' },
      { id: 'ibus_out', label: 'ibus', direction: 'output', protocol: 'ibus', side: 'right' },
      { id: 'dbus_out', label: 'dbus', direction: 'output', protocol: 'dbus', side: 'right' },
      { id: 'dbg_in', label: 'jtag', direction: 'input', protocol: 'debug', side: 'left' },
    ],
    defaultParams: {
      variant: 'minimal',
      isaExtensions: 'RV32I',
      busWidth: 32,
      mulDiv: false,
      compressed: false,
      debugSupport: false,
      branchPredictor: false,
      icacheBytes: 0,
      dcacheBytes: 0,
      resetAddress: '0x00000000',
    },
    tags: ['cpu', 'riscv', 'vexriscv', 'rv32', 'litex'],
  },
  {
    kind: 'picorv32',
    category: 'cpu',
    name: 'PicoRV32 Core',
    shortLabel: 'PicoRV32',
    description: 'Size-optimized, multi-cycle 32-bit RISC-V core ideal for constrained LUT budgets like Gowin GW1NR-9C.',
    litexClass: 'litex.soc.cores.cpu.picorv32.core.PicoRV32',
    defaultPorts: [
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'rst_in', label: 'rst', direction: 'input', protocol: 'reset', side: 'top' },
      { id: 'irq_in', label: 'irq', direction: 'input', protocol: 'irq', side: 'bottom' },
      { id: 'wb_out', label: 'wb', direction: 'output', protocol: 'wishbone', side: 'right' },
    ],
    defaultParams: {
      variant: 'minimal',
      isaExtensions: 'RV32IMC',
      busWidth: 32,
      mulDiv: true,
      compressed: true,
      debugSupport: false,
      branchPredictor: false,
      icacheBytes: 0,
      dcacheBytes: 0,
      resetAddress: '0x00000000',
    },
    tags: ['cpu', 'riscv', 'picorv32', 'compact', 'rv32imc'],
  },
  {
    kind: 'wishbone_interconnect',
    category: 'bus',
    name: 'Wishbone Interconnect',
    shortLabel: 'Wishbone Bus',
    description: 'LiteX shared 32-bit Wishbone B4 crossbar and CSR address decoder bridging CPU masters to memories and peripherals.',
    litexClass: 'litex.soc.interconnect.wishbone.InterconnectShared',
    defaultPorts: [
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'rst_in', label: 'rst', direction: 'input', protocol: 'reset', side: 'top' },
      { id: 'ibus_in', label: 'ibus', direction: 'input', protocol: 'ibus', side: 'left' },
      { id: 'dbus_in', label: 'dbus', direction: 'input', protocol: 'dbus', side: 'left' },
      { id: 'wb_in', label: 'wb_m', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'wb_mem', label: 'mem', direction: 'output', protocol: 'wishbone', side: 'right' },
      { id: 'wb_csr', label: 'csr', direction: 'output', protocol: 'wishbone', side: 'right' },
      { id: 'axi_out', label: 'axi', direction: 'output', protocol: 'axi-lite', side: 'bottom' },
    ],
    defaultParams: {
      dataWidth: 32,
      addressWidth: 32,
      arbitration: 'round-robin',
      csrDataWidth: 32,
      csrPaging: 2048,
      timeoutCycles: 65536,
    },
    tags: ['bus', 'interconnect', 'wishbone', 'csr', 'decoder'],
  },
  {
    kind: 'axi_lite_bridge',
    category: 'bus',
    name: 'AXI-Lite Bridge',
    shortLabel: 'AXI-Lite',
    description: 'Protocol adapter translating LiteX Wishbone transactions to AXI4-Lite for custom register-mapped IP.',
    litexClass: 'litex.soc.interconnect.axi.Wishbone2AXILite',
    defaultPorts: [
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'wb_in', label: 'wb_s', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'axi_out', label: 'axi_m', direction: 'output', protocol: 'axi-lite', side: 'right' },
    ],
    defaultParams: {
      dataWidth: 32,
      addressWidth: 32,
      enableReadPost: true,
    },
    tags: ['bus', 'axi', 'axi-lite', 'bridge', 'adapter'],
  },
  {
    kind: 'rom',
    category: 'memory',
    name: 'Boot ROM',
    shortLabel: 'Boot ROM',
    description: 'Integrated read-only boot memory (BSRAM) containing the LiteX BIOS or minimal bootloader.',
    litexClass: 'litex.soc.interconnect.wishbone.SRAM (read_only=True)',
    defaultBaseAddress: 0x00000000,
    defaultSizeBytes: 16 * 1024,
    memoryType: 'rom',
    defaultPorts: [
      { id: 'wb_in', label: 'wb', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
    ],
    defaultParams: {
      initSource: 'litex_bios',
      readOnly: true,
      memRegionName: 'rom',
    },
    tags: ['memory', 'rom', 'bios', 'boot', 'bsram'],
  },
  {
    kind: 'sram',
    category: 'memory',
    name: 'Internal SRAM',
    shortLabel: 'SRAM',
    description: 'On-chip Block SRAM region for stack, heap, and fast bare-metal execution within GW1NR-9C BSRAM tiles.',
    litexClass: 'litex.soc.interconnect.wishbone.SRAM',
    defaultBaseAddress: 0x10000000,
    defaultSizeBytes: 16 * 1024,
    memoryType: 'sram',
    defaultPorts: [
      { id: 'wb_in', label: 'wb', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
    ],
    defaultParams: {
      readOnly: false,
      memRegionName: 'sram',
      ecc: false,
    },
    tags: ['memory', 'sram', 'ram', 'bsram'],
  },
  {
    kind: 'sdram_ctrl',
    category: 'memory',
    name: 'PSRAM / SDRAM Ctrl',
    shortLabel: 'Mem Ctrl',
    description: 'External/embedded memory controller (conceptual HyperRAM / PSRAM adapter for GW1NR-9C 8 MB embedded PSRAM).',
    litexClass: 'litedram / GW1NR-9C PSRAM controller (verify IP)',
    defaultBaseAddress: 0x40000000,
    defaultSizeBytes: 8 * 1024 * 1024,
    memoryType: 'psram',
    defaultPorts: [
      { id: 'wb_in', label: 'wb', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'io_out', label: 'mem_io', direction: 'bidirectional', protocol: 'io', side: 'right' },
    ],
    defaultParams: {
      memoryKind: 'GW1NR-9C Embedded PSRAM (HyperRAM)',
      dataWidth: 8,
      burstLength: 16,
      verifiedOnTangNano9k: false,
    },
    tags: ['memory', 'sdram', 'psram', 'hyperram', 'main_ram'],
  },
  {
    kind: 'uart',
    category: 'peripheral',
    name: 'UART Controller',
    shortLabel: 'UART',
    description: 'LiteX serial console transceiver connected to the Tang Nano 9K BL702 USB-UART bridge.',
    litexClass: 'litex.soc.cores.uart.UART',
    defaultBaseAddress: 0xf0001000,
    defaultSizeBytes: 0x800,
    memoryType: 'csr',
    defaultIrq: 0,
    defaultExternalSignals: ['serial_tx', 'serial_rx'],
    defaultPorts: [
      { id: 'wb_in', label: 'csr', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'irq_out', label: 'irq', direction: 'output', protocol: 'irq', side: 'bottom' },
      { id: 'io_out', label: 'tx/rx', direction: 'bidirectional', protocol: 'io', side: 'right' },
    ],
    defaultParams: {
      baudRate: 115200,
      rxFifoDepth: 16,
      txFifoDepth: 16,
      withDynamicBaudrate: false,
    },
    tags: ['peripheral', 'uart', 'serial', 'console', 'csr'],
  },
  {
    kind: 'gpio',
    category: 'peripheral',
    name: 'GPIO Controller',
    shortLabel: 'GPIO',
    description: 'Memory-mapped parallel I/O block controlling Tang Nano 9K LEDs, push buttons, or header pins.',
    litexClass: 'litex.soc.cores.gpio.GPIOTristate',
    defaultBaseAddress: 0xf0001800,
    defaultSizeBytes: 0x800,
    memoryType: 'csr',
    defaultExternalSignals: ['leds_n[0]', 'leds_n[1]', 'leds_n[2]', 'leds_n[3]'],
    defaultPorts: [
      { id: 'wb_in', label: 'csr', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'axi_in', label: 'axi', direction: 'input', protocol: 'axi-lite', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'io_out', label: 'pads', direction: 'bidirectional', protocol: 'io', side: 'right' },
    ],
    defaultParams: {
      width: 4,
      mode: 'output',
      activeLow: true,
    },
    tags: ['peripheral', 'gpio', 'led', 'button', 'io'],
  },
  {
    kind: 'timer',
    category: 'peripheral',
    name: 'Timer0',
    shortLabel: 'Timer',
    description: 'LiteX 32-bit reloadable countdown timer generating periodic system tick interrupts.',
    litexClass: 'litex.soc.cores.timer.Timer',
    defaultBaseAddress: 0xf0002000,
    defaultSizeBytes: 0x800,
    memoryType: 'csr',
    defaultIrq: 1,
    defaultPorts: [
      { id: 'wb_in', label: 'csr', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'irq_out', label: 'irq', direction: 'output', protocol: 'irq', side: 'bottom' },
    ],
    defaultParams: {
      width: 32,
      withUptime: false,
    },
    tags: ['peripheral', 'timer', 'tick', 'irq'],
  },
  {
    kind: 'spi',
    category: 'peripheral',
    name: 'SPI Master',
    shortLabel: 'SPI',
    description: 'Serial Peripheral Interface master for SPI NOR flash, SD cards, displays, or sensors.',
    litexClass: 'litex.soc.cores.spi.SPIMaster',
    defaultBaseAddress: 0xf0002800,
    defaultSizeBytes: 0x800,
    memoryType: 'csr',
    defaultIrq: 2,
    defaultExternalSignals: ['spi_clk', 'spi_cs_n', 'spi_mosi', 'spi_miso'],
    defaultPorts: [
      { id: 'wb_in', label: 'csr', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'irq_out', label: 'irq', direction: 'output', protocol: 'irq', side: 'bottom' },
      { id: 'io_out', label: 'spi', direction: 'bidirectional', protocol: 'io', side: 'right' },
    ],
    defaultParams: {
      dataWidth: 8,
      spiClockMhz: 6.75,
      csCount: 1,
      mode: 0,
    },
    tags: ['peripheral', 'spi', 'flash', 'sd', 'master'],
  },
  {
    kind: 'i2c',
    category: 'peripheral',
    name: 'I2C Master',
    shortLabel: 'I2C',
    description: 'Two-wire open-drain I2C master using LiteX bit-bang CSR interface for low-speed sensors and EEPROMs.',
    litexClass: 'litex.soc.cores.bitbang.I2CMaster',
    defaultBaseAddress: 0xf0003000,
    defaultSizeBytes: 0x800,
    memoryType: 'csr',
    defaultExternalSignals: ['i2c_scl', 'i2c_sda'],
    defaultPorts: [
      { id: 'wb_in', label: 'csr', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'io_out', label: 'i2c', direction: 'bidirectional', protocol: 'io', side: 'right' },
    ],
    defaultParams: {
      speedKhz: 100,
      pullUpsExternal: true,
    },
    tags: ['peripheral', 'i2c', 'sensor', 'twi'],
  },
  {
    kind: 'irq_ctrl',
    category: 'peripheral',
    name: 'Interrupt Controller',
    shortLabel: 'IRQ Ctrl',
    description: 'Aggregates peripheral event lines (UART, Timer, SPI) into the CPU external interrupt input vector.',
    litexClass: 'LiteX SoC Interrupt Map (auto-wired)',
    defaultBaseAddress: 0xf0003800,
    defaultSizeBytes: 0x800,
    memoryType: 'csr',
    defaultPorts: [
      { id: 'wb_in', label: 'csr', direction: 'input', protocol: 'wishbone', side: 'left' },
      { id: 'irq_in', label: 'src', direction: 'input', protocol: 'irq', side: 'right' },
      { id: 'irq_out', label: 'cpu', direction: 'output', protocol: 'irq', side: 'top' },
    ],
    defaultParams: {
      lines: 32,
      priorityScheme: 'fixed-low-id',
    },
    tags: ['interrupt', 'irq', 'plic', 'ctrl'],
  },
  {
    kind: 'debug_jtag',
    category: 'debug',
    name: 'Debug Bridge (JTAG)',
    shortLabel: 'Debug',
    description: 'Optional JTAG or UART-bone debug bridge for halting CPU, reading CSRs, and loading firmware.',
    litexClass: 'litex.soc.cores.uart.UARTWishboneBridge / JTAG',
    defaultPorts: [
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'dbg_out', label: 'jtag', direction: 'output', protocol: 'debug', side: 'right' },
      { id: 'wb_out', label: 'wb', direction: 'output', protocol: 'wishbone', side: 'right' },
    ],
    defaultParams: {
      bridgeType: 'uartbone',
      baudRate: 115200,
      enabled: false,
    },
    tags: ['debug', 'jtag', 'uartbone', 'wishbone'],
  },
  {
    kind: 'clock_gen',
    category: 'clock',
    name: 'CRG / rPLL Clock Gen',
    shortLabel: 'Clock Gen',
    description: 'Gowin rPLL clock generator deriving sys_clk (e.g. 27 MHz or 54 MHz) from the Tang Nano 9K 27 MHz crystal.',
    litexClass: 'litex.soc.cores.clock.gowin_gw1n.GW1NPLL',
    defaultExternalSignals: ['clk27'],
    defaultPorts: [
      { id: 'io_in', label: 'xtal', direction: 'input', protocol: 'io', side: 'left' },
      { id: 'clk_sys', label: 'sys_clk', direction: 'output', protocol: 'clock', side: 'right' },
      { id: 'clk_aux', label: 'aux_clk', direction: 'output', protocol: 'clock', side: 'bottom' },
    ],
    defaultParams: {
      inputMhz: 27,
      outputMhz: 27,
      auxMhz: 54,
      usePll: false,
      domainName: 'sys',
    },
    tags: ['clock', 'pll', 'rpll', 'crg', '27mhz'],
  },
  {
    kind: 'reset_ctrl',
    category: 'reset',
    name: 'Reset Controller',
    shortLabel: 'Reset Ctrl',
    description: 'Synchronizes external push-button reset (active-low) and PLL lock into a clean synchronous sys_rst pulse.',
    litexClass: 'migen.genlib.resetsync.AsyncResetSynchronizer',
    defaultExternalSignals: ['rst_n'],
    defaultPorts: [
      { id: 'io_in', label: 'btn_n', direction: 'input', protocol: 'io', side: 'left' },
      { id: 'clk_in', label: 'clk', direction: 'input', protocol: 'clock', side: 'top' },
      { id: 'rst_out', label: 'sys_rst', direction: 'output', protocol: 'reset', side: 'right' },
    ],
    defaultParams: {
      activeLowInput: true,
      syncStages: 2,
      porCycles: 256,
    },
    tags: ['reset', 'por', 'synchronizer', 'button'],
  },
  {
    kind: 'pin_interface',
    category: 'io',
    name: 'Tang Nano 9K I/O Pads',
    shortLabel: 'FPGA Pins',
    description: 'Physical package boundary interface mapping SoC peripheral signals to Gowin GW1NR-9C QFN88 pins.',
    litexClass: 'Tang Nano 9K Platform Constraint Boundary',
    defaultPorts: [
      { id: 'io_in', label: 'pads', direction: 'bidirectional', protocol: 'io', side: 'left' },
    ],
    defaultParams: {
      board: 'Sipeed Tang Nano 9K',
      package: 'QFN88',
      defaultStandard: 'LVCMOS33',
    },
    tags: ['io', 'pins', 'pads', 'cst', 'tang_nano_9k'],
  },
  {
    kind: 'subsystem_group',
    category: 'group',
    name: 'Subsystem Group',
    shortLabel: 'Group',
    description: 'Visual hierarchy frame for organizing related blocks (e.g., Compute Core, Peripheral Fabric, CRG).',
    litexClass: 'Hierarchical Annotation Frame',
    defaultPorts: [],
    defaultParams: {
      collapsed: false,
      note: 'Logical grouping container for architectural clarity.',
    },
    tags: ['group', 'hierarchy', 'subsystem', 'frame'],
  },
];

export function getCatalogItem(kind: BlockKind): CatalogItem {
  const item = COMPONENT_CATALOG.find((c) => c.kind === kind);
  if (!item) {
    throw new Error(`Unknown block kind: ${kind}`);
  }
  return item;
}

export function createBlockFromCatalog(
  kind: BlockKind,
  existingBlocks: SocBlockConfig[],
  position: { x: number; y: number }
): SocBlockConfig {
  const item = getCatalogItem(kind);
  const sameKindCount = existingBlocks.filter((b) => b.kind === kind).length;
  const id = `${kind}_${Date.now().toString(36)}_${sameKindCount + 1}`;
  const suffix = sameKindCount > 0 ? ` ${sameKindCount + 1}` : '';

  // Auto-select non-overlapping CSR base address for peripherals
  let baseAddress = item.defaultBaseAddress;
  if (item.memoryType === 'csr' && baseAddress !== undefined) {
    const usedCsrs = existingBlocks
      .filter((b) => b.memoryType === 'csr' && b.baseAddress !== undefined)
      .map((b) => b.baseAddress as number);
    while (usedCsrs.includes(baseAddress)) {
      baseAddress += 0x800;
    }
  }

  // Auto-select next free IRQ line
  let irqNumber = item.defaultIrq;
  if (irqNumber !== undefined) {
    const usedIrqs = new Set(
      existingBlocks
        .filter((b) => b.irqNumber !== undefined)
        .map((b) => b.irqNumber as number)
    );
    while (usedIrqs.has(irqNumber)) {
      irqNumber += 1;
    }
  }

  return {
    id,
    kind,
    category: item.category,
    name: `${item.shortLabel}${suffix}`,
    subtitle: item.category === 'cpu' ? String(item.defaultParams.isaExtensions) : undefined,
    description: item.description,
    position,
    width: kind === 'subsystem_group' ? 420 : undefined,
    height: kind === 'subsystem_group' ? 280 : undefined,
    ports: item.defaultPorts.map((p) => ({ ...p })),
    clockDomain: kind === 'clock_gen' || kind === 'pin_interface' || kind === 'subsystem_group' ? undefined : 'sys',
    resetSignal: kind === 'clock_gen' || kind === 'reset_ctrl' || kind === 'pin_interface' || kind === 'subsystem_group' ? undefined : 'sys_rst',
    baseAddress,
    sizeBytes: item.defaultSizeBytes,
    memoryType: item.memoryType,
    irqNumber,
    params: { ...item.defaultParams },
    externalSignals: item.defaultExternalSignals ? [...item.defaultExternalSignals] : undefined,
    litexClass: item.litexClass,
  };
}
