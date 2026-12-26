export type BlockCategory =
  | 'cpu'
  | 'bus'
  | 'memory'
  | 'peripheral'
  | 'clock'
  | 'reset'
  | 'io'
  | 'debug'
  | 'group';

export type SignalProtocol =
  | 'wishbone'
  | 'axi-lite'
  | 'ibus'
  | 'dbus'
  | 'clock'
  | 'reset'
  | 'irq'
  | 'io'
  | 'debug';

export type BlockKind =
  | 'picorv32'
  | 'vexriscv'
  | 'wishbone_interconnect'
  | 'axi_lite_bridge'
  | 'sram'
  | 'rom'
  | 'sdram_ctrl'
  | 'uart'
  | 'gpio'
  | 'spi'
  | 'i2c'
  | 'timer'
  | 'irq_ctrl'
  | 'debug_jtag'
  | 'clock_gen'
  | 'reset_ctrl'
  | 'pin_interface'
  | 'subsystem_group';

export type WorkspaceView =
  | 'canvas'
  | 'riscv'
  | 'memory'
  | 'clocks'
  | 'pins'
  | 'resources'
  | 'code'
  | 'build'
  | 'docs';

export interface PortDef {
  id: string;
  label: string;
  direction: 'input' | 'output' | 'bidirectional';
  protocol: SignalProtocol;
  side: 'left' | 'right' | 'top' | 'bottom';
}

export interface ResourceUsage {
  lut: number;
  ff: number;
  bsram: number;
  dsp: number;
  io: number;
}

export interface CpuParams {
  variant: 'minimal' | 'standard' | 'full';
  isaExtensions: string; // e.g. RV32IMC
  busWidth: 32;
  mulDiv: boolean;
  compressed: boolean;
  debugSupport: boolean;
  branchPredictor: boolean;
  icacheBytes: number;
  dcacheBytes: number;
  resetAddress: number;
}

export interface SocBlockConfig {
  id: string;
  kind: BlockKind;
  category: BlockCategory;
  name: string;
  subtitle?: string;
  description: string;
  position: { x: number; y: number };
  parentGroupId?: string;
  width?: number;
  height?: number;
  ports: PortDef[];
  clockDomain?: string;
  resetSignal?: string;
  // Memory-mapped attributes
  baseAddress?: number;
  sizeBytes?: number;
  memoryType?: 'rom' | 'sram' | 'psram' | 'csr' | 'sdram';
  // Peripheral / IRQ attributes
  irqNumber?: number;
  // User-editable typed parameters
  params: Record<string, string | number | boolean>;
  // Optional user override for resource estimates
  resourceOverride?: Partial<ResourceUsage>;
  // Reference synthesis result (only populated after explicit simulated or imported report)
  synthesisResult?: Partial<ResourceUsage>;
  // Board-level signal names exposed by this block
  externalSignals?: string[];
  // Documentation summary
  litexClass?: string;
}

export interface SocConnection {
  id: string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
  protocol: SignalProtocol;
  label?: string;
}

export type PinVerificationStatus = 'reference' | 'user-confirmed' | 'unverified';

export interface PinConstraint {
  id: string;
  signalName: string;
  blockId: string;
  pin: string; // e.g. "52", "17", "UNASSIGNED"
  ioStandard: 'LVCMOS33' | 'LVCMOS18' | 'LVDS25';
  bank: number | null;
  direction: 'IN' | 'OUT' | 'INOUT';
  pullMode: 'NONE' | 'UP' | 'DOWN';
  driveMa?: number;
  boardFunction?: string;
  verification: PinVerificationStatus;
  notes?: string;
}

export interface TangNanoPinRef {
  pin: string;
  bank: number;
  ioStandard: 'LVCMOS33' | 'LVCMOS18' | 'LVDS25';
  label: string;
  category: 'clock' | 'uart' | 'led' | 'button' | 'flash' | 'header' | 'hdmi' | 'sd';
  header?: string;
  verification: PinVerificationStatus;
  notes: string;
}

export interface SocProject {
  schemaVersion: 1;
  id: string;
  name: string;
  description: string;
  targetBoardId: 'tang_nano_9k';
  busTopology: 'wishbone' | 'axi-lite-bridged';
  primaryClockMhz: number;
  inputClockMhz: number;
  uartBaudRate: number;
  updatedAt: string;
  blocks: SocBlockConfig[];
  connections: SocConnection[];
  pinConstraints: PinConstraint[];
}

export type ValidationSeverity = 'error' | 'warning' | 'info';

export type ValidationCategory =
  | 'cpu'
  | 'bus'
  | 'memory'
  | 'peripheral'
  | 'pins'
  | 'clock'
  | 'params';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  category: ValidationCategory;
  title: string;
  detail: string;
  blockId?: string;
  pinId?: string;
  suggestedFix?: string;
}

export interface MemoryRegion {
  blockId: string;
  name: string;
  kind: BlockKind;
  memoryType: 'rom' | 'sram' | 'psram' | 'csr' | 'sdram';
  baseAddress: number;
  endAddress: number; // exclusive
  sizeBytes: number;
  aligned: boolean;
  overlapsWith: string[];
  irqNumber?: number;
}

export interface RegisterEntry {
  offset: number;
  name: string;
  access: 'R' | 'W' | 'RW';
  width: number;
  description: string;
}

export interface BlockResourceRow {
  blockId: string;
  name: string;
  kind: BlockKind;
  category: BlockCategory;
  estimated: ResourceUsage;
  override?: Partial<ResourceUsage>;
  effective: ResourceUsage;
  synthesis?: Partial<ResourceUsage>;
  isOverridden: boolean;
  notes: string;
}

export interface ResourceSummary {
  rows: BlockResourceRow[];
  totalEstimated: ResourceUsage;
  totalEffective: ResourceUsage;
  capacity: ResourceUsage;
  utilizationPct: {
    lut: number;
    ff: number;
    bsram: number;
    dsp: number;
    io: number;
  };
  warnings: string[];
}

export interface GeneratedFile {
  path: string;
  label: string;
  language: 'python' | 'verilog' | 'json' | 'c' | 'cst' | 'markdown';
  description: string;
  content: string;
}

export type BuildStageId =
  | 'litex_config'
  | 'hdl_gen'
  | 'yosys_synth'
  | 'nextpnr_pnr'
  | 'apicula_pack'
  | 'openfpgaloader';

export type BuildStageStatus = 'idle' | 'blocked' | 'running' | 'passed' | 'warning' | 'failed';

export interface BuildStageState {
  id: BuildStageId;
  order: number;
  name: string;
  toolLabel: string;
  description: string;
  inputs: string[];
  outputs: string[];
  dependsOn: BuildStageId[];
  status: BuildStageStatus;
  durationMs: number;
  logs: string[];
  artifacts: string[];
}
