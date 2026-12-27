import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Cpu, Layers, FileCode2, Play, ShieldCheck } from 'lucide-react';
import { TANG_NANO_9K_PROFILE } from '@/src/domain/tangNano9k';
import { useSoc } from '@/src/store/socStore';
import { useScrollReveal } from '@/src/hooks/useScrollReveal';
import { Button } from './ui/button';

export function LandingPage({ onEnterBuilder }: { onEnterBuilder: () => void }) {
  const { dispatch, resources } = useSoc();
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(0);
  const [activePreview, setActivePreview] = useState<'vexriscv' | 'picorv32'>('vexriscv');

  useScrollReveal(rootRef);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const launchBuilder = (view: 'canvas' | 'riscv' | 'code' | 'build' = 'canvas') => {
    dispatch({ type: 'SET_VIEW', view });
    onEnterBuilder();
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-background text-foreground">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-foreground whitespace-nowrap shrink-0"
          >
            <img
              src="/favicon.svg"
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-[6px]"
              aria-hidden="true"
            />
            <span>LiteX SoC Studio</span>
          </a>
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground"
          >
            <a href="#architecture" className="nav-link-slide hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              Architecture
            </a>
            <a href="#hardware" className="nav-link-slide hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              Target FPGA
            </a>
            <a href="#cores" className="nav-link-slide hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              Cores
            </a>
            <a href="#toolchain" className="nav-link-slide hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              Toolchain
            </a>
          </nav>
          <div className="shrink-0">
            <Button onClick={() => launchBuilder('canvas')} className="whitespace-nowrap">
              Open Builder
            </Button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-surface">
          <div className="relative mx-auto max-w-6xl px-6 py-16 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5 space-y-6">
                <p className="text-xs font-medium text-muted-foreground animate-hero-rise">
                  Sipeed Tang Nano 9K · Gowin GW1NR-9C · Browser-only EDA
                </p>
                <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl leading-[1.08] [text-wrap:balance] animate-hero-rise stagger-1">
                  Visual SoC architecture for LiteX and RISC-V.
                </h1>
                <p className="text-base leading-relaxed text-muted-foreground max-w-prose animate-hero-rise stagger-2">
                  Compose PicoRV32 and VexRiscv systems, validate memory maps and pin constraints,
                  inspect deterministic LiteX Python output, and simulate the open Gowin build
                  pipeline directly in your browser.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2 animate-hero-rise stagger-3">
                  <Button size="lg" onClick={() => launchBuilder('canvas')}>
                    Open Builder
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => launchBuilder('code')}>
                    Inspect Codegen
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground pt-1 animate-hero-rise stagger-4">
                  Zero backend · Client-side validation · Local storage persistence
                </p>
              </div>

              {/* Interactive SoC Architecture Preview */}
              <div
                className="lg:col-span-7"
                style={{ transform: `translateY(${Math.min(28, scrollY * 0.06)}px)` }}
              >
                <div className="animate-hero-rise stagger-3 rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
                    <span className="text-xs font-medium text-foreground">
                      Interactive Reference Topology
                    </span>
                    <div className="flex items-center gap-1 rounded-md bg-muted p-0.5">
                      <button
                        type="button"
                        onClick={() => setActivePreview('vexriscv')}
                        className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          activePreview === 'vexriscv'
                            ? 'bg-card text-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        VexRiscv
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePreview('picorv32')}
                        className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          activePreview === 'picorv32'
                            ? 'bg-card text-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        PicoRV32
                      </button>
                    </div>
                  </div>

                  <div className="p-5 bg-[#0f1217]">
                    <svg
                      viewBox="0 0 696 310"
                      role="img"
                      aria-label="Preview diagram of a LiteX RISC-V SoC targeting Tang Nano 9K"
                      className="w-full h-auto"
                    >
                      {/* Edges */}
                      <path
                        d="M 135 80 H 190"
                        stroke="#f5b056"
                        strokeWidth="1.9"
                        className="signal-edge-animated"
                        fill="none"
                      />
                      <path
                        d="M 135 165 H 190"
                        stroke="#f07178"
                        strokeWidth="1.75"
                        fill="none"
                      />
                      {activePreview === 'vexriscv' ? (
                        <>
                          <path d="M 330 105 H 390" stroke="#38bdf8" strokeWidth="2" className="signal-edge-animated" fill="none" />
                          <path d="M 330 140 H 390" stroke="#2dd4bf" strokeWidth="2" className="signal-edge-animated" fill="none" />
                        </>
                      ) : (
                        <path d="M 330 122 H 390" stroke="#60a5fa" strokeWidth="2.2" className="signal-edge-animated" fill="none" />
                      )}
                      <path d="M 495 100 H 535 V 55 H 555" stroke="#60a5fa" strokeWidth="1.7" strokeOpacity="0.9" fill="none" />
                      <path d="M 495 112 H 555" stroke="#60a5fa" strokeWidth="1.7" strokeOpacity="0.9" fill="none" />
                      <path d="M 495 128 H 535 V 172 H 555" stroke="#60a5fa" strokeWidth="1.7" strokeOpacity="0.9" fill="none" />
                      <path d="M 495 142 H 525 V 230 H 555" stroke="#60a5fa" strokeWidth="1.7" strokeOpacity="0.9" fill="none" />
                      <path d="M 260 180 V 250 H 555" stroke="#c084fc" strokeWidth="1.5" strokeOpacity="0.85" strokeDasharray="4 4" fill="none" />

                      {/* CRG */}
                      <g transform="translate(20, 48)">
                        <rect width="115" height="62" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                        <text x="12" y="27" fill="#f8fafc" className="text-[11px] font-semibold">CRG · 27 MHz</text>
                        <text x="12" y="45" fill="#b4becd" className="font-mono text-[9.5px]">XTAL / rPLL</text>
                      </g>

                      {/* Reset */}
                      <g transform="translate(20, 134)">
                        <rect width="115" height="62" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                        <text x="12" y="27" fill="#f8fafc" className="text-[11px] font-semibold">Reset Ctrl</text>
                        <text x="12" y="45" fill="#b4becd" className="font-mono text-[9.5px]">S1 active-low</text>
                      </g>

                      {/* CPU */}
                      <g transform="translate(190, 68)">
                        <rect width="140" height="112" rx="9" fill="#202633" stroke="#60a5fa" strokeWidth="1.3" />
                        <text x="14" y="34" fill="#ffffff" className="text-[13px] font-semibold">
                          {activePreview === 'vexriscv' ? 'VexRiscv Core' : 'PicoRV32 Core'}
                        </text>
                        <text x="14" y="54" fill="#cbd5e1" className="font-mono text-[10px]">
                          {activePreview === 'vexriscv' ? 'RV32I · minimal' : 'RV32I · compact'}
                        </text>
                        <text x="14" y="76" fill="#cbd5e1" className="font-mono text-[9.5px]">
                          {activePreview === 'vexriscv' ? 'I-Bus + D-Bus' : 'Unified Wishbone'}
                        </text>
                        <text x="14" y="96" fill="#93c5fd" className="font-mono text-[9.5px] font-medium">
                          {activePreview === 'vexriscv' ? '~1,480 LUT est.' : '~980 LUT est.'}
                        </text>
                      </g>

                      {/* Wishbone Interconnect */}
                      <g transform="translate(390, 76)">
                        <rect width="105" height="92" rx="8" fill="#1c212b" stroke="#364050" strokeWidth="1.2" />
                        <text x="12" y="32" fill="#f8fafc" className="text-[11px] font-semibold">Wishbone B4</text>
                        <text x="12" y="50" fill="#b4becd" className="font-mono text-[9.5px]">32-bit Shared</text>
                        <text x="12" y="70" fill="#b4becd" className="font-mono text-[9px]">CSR Decoder</text>
                      </g>

                      {/* Right column memories & peripherals */}
                      {[
                        { y: 26, title: 'Boot ROM', meta: '16 KB · 0x00000000' },
                        { y: 84, title: 'Internal SRAM', meta: '16 KB · 0x10000000' },
                        { y: 142, title: 'UART Console', meta: '115200 · IRQ 0' },
                        { y: 200, title: 'GPIO · Timer0', meta: 'LED[3:0] · IRQ 1' },
                      ].map((item) => (
                        <g key={item.title} transform={`translate(555, ${item.y})`}>
                          <rect width="124" height="48" rx="7" fill="#1c212b" stroke="#364050" strokeWidth="1.15" />
                          <text x="11" y="22" fill="#f8fafc" className="text-[10.5px] font-semibold">{item.title}</text>
                          <text x="11" y="37" fill="#b4becd" className="font-mono text-[8.5px]">{item.meta}</text>
                        </g>
                      ))}

                      {/* Label */}
                      <text x="275" y="272" fill="#cbd5e1" className="font-mono text-[9.5px]">
                        Peripheral IRQ Vector (Timer0 · UART · SPI)
                      </text>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Hardware Summary Strip */}
            <div className="mt-14 grid grid-cols-2 gap-6 border-t border-border pt-8 lg:grid-cols-4">
              {[
                { label: 'Logic Units (LUT4)', value: '8,640', sub: 'Gowin GW1NR-9C reference' },
                { label: 'Block SRAM Tiles', value: '26 × 18 Kb', sub: '~468 Kbit on-chip memory' },
                { label: 'Supported Cores', value: '2 RISC-V', sub: 'PicoRV32 & VexRiscv' },
                { label: 'Current Estimate', value: `${resources.utilizationPct.lut}% LUT`, sub: `${resources.totalEffective.lut} / 8,640 active project` },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`space-y-1 scroll-reveal transition-stagger-${idx + 1}`}
                >
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                  <div className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                    {stat.value}
                  </div>
                  <div className="text-xs text-muted-foreground">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture Capabilities */}
        <section id="architecture" className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl space-y-3 scroll-reveal">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              End-to-end SoC modeling without guesswork
            </h2>
            <p className="text-base text-muted-foreground">
              Every block edit on the visual canvas propagates deterministically across validation,
              memory mapping, resource estimation, source code generation, and build simulation.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Layers,
                title: 'Block-Diagram Canvas',
                body: 'Connect CPU masters, Wishbone B4 / AXI-Lite buses, memories, peripherals, clocks, resets, and pads with live protocol checks.',
              },
              {
                icon: ShieldCheck,
                title: 'Deterministic Validation',
                body: 'Flags missing CPUs, memory overlaps, misaligned CSR bases, duplicate IRQ lines, CDC risks, and unmapped or conflicting QFN88 pins.',
              },
              {
                icon: FileCode2,
                title: 'Live LiteX Codegen',
                body: 'Generates soc.py, platform_tangnano9k.py, tangnano9k.cst, top.v, memory_map.h/json, and a downloadable ZIP package.',
              },
              {
                icon: Play,
                title: 'Simulated Build Flow',
                body: 'Steps through LiteX, HDL gen, Yosys, nextpnr-gowin, Apicula, and OpenFPGALoader with explicit simulation transparency.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`space-y-3 border-t border-border pt-5 scroll-reveal transition-stagger-${idx + 1}`}
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Target FPGA Hardware Showcase */}
        <section id="hardware" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="grid gap-12 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 overflow-hidden rounded-xl border border-border bg-card scroll-reveal">
                <img
                  src="/src/assets/images/tang_nano_fpga_studio_1798297927181.jpg"
                  alt="Sipeed Tang Nano 9K FPGA development board macro photograph"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover min-h-[280px] transition-transform duration-700 ease-out hover:scale-[1.02]"
                />
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between space-y-6 scroll-reveal transition-stagger-2">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Target Hardware Profile
                  </p>
                  <h2 className="text-3xl font-bold tracking-tight text-foreground">
                    {TANG_NANO_9K_PROFILE.boardName}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Built around the {TANG_NANO_9K_PROFILE.fpgaPart} ({TANG_NANO_9K_PROFILE.package})
                    with open-source Gowin toolchain support via Yosys, nextpnr-gowin, and Project Apicula.
                    All pin defaults are explicitly labeled as reference values for user verification.
                  </p>
                </div>

                <div className="divide-y divide-border border-y border-border text-sm">
                  {[
                    ['Part Number', TANG_NANO_9K_PROFILE.fpgaPart],
                    ['Logic Capacity', '8,640 LUT4 · 6,480 Flip-Flops'],
                    ['Block SRAM', '26 × 18 Kbit (468 Kbit total)'],
                    ['DSP Multipliers', '20 × 18×18 MULTALU'],
                    ['On-board Clock', '27 MHz oscillator · 2 rPLLs'],
                    ['Embedded / Flash', '8 MB PSRAM · 4 MB SPI Flash'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-2.5 gap-4">
                      <span className="text-muted-foreground">{k}</span>
                      <span className="font-mono text-xs text-foreground tabular-nums text-right">
                        {v}
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <Button variant="outline" onClick={() => launchBuilder('canvas')}>
                    Explore Board & Pins in Builder
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RISC-V Core Comparison Teaser */}
        <section id="cores" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid gap-12 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 space-y-6 scroll-reveal">
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground">CPU Architecture</p>
                <h2 className="text-3xl font-bold tracking-tight text-foreground">
                  Choose between VexRiscv and PicoRV32
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Evaluate throughput, bus topology, ISA extensions (M, C), and estimated GW1NR-9C
                  resource footprints before committing your SoC architecture.
                </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface border-b border-border text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Attribute</th>
                      <th className="px-4 py-2.5 font-medium">VexRiscv</th>
                      <th className="px-4 py-2.5 font-medium">PicoRV32</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono tabular-nums">
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-foreground">Pipeline</td>
                      <td className="px-4 py-2.5 text-muted-foreground">Pipelined</td>
                      <td className="px-4 py-2.5 text-muted-foreground">Multi-cycle</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-foreground">Host Bus</td>
                      <td className="px-4 py-2.5 text-muted-foreground">I-Bus + D-Bus</td>
                      <td className="px-4 py-2.5 text-muted-foreground">Unified WB</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-foreground">Est. Minimal LUT</td>
                      <td className="px-4 py-2.5 text-foreground">~1,480 LUT4</td>
                      <td className="px-4 py-2.5 text-foreground">~980 LUT4</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-foreground">JTAG Debug</td>
                      <td className="px-4 py-2.5 text-muted-foreground">Supported</td>
                      <td className="px-4 py-2.5 text-muted-foreground">External / PCPI</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <Button variant="outline" onClick={() => launchBuilder('riscv')}>
                <Cpu className="h-4 w-4" />
                Open RISC-V Configurator
              </Button>
            </div>

            <div className="lg:col-span-6 overflow-hidden rounded-xl border border-border bg-card scroll-reveal transition-stagger-2">
              <img
                src="/src/assets/images/silicon_die_blueprint_1798297926735.jpg"
                alt="Top-down architectural macro photograph of an etched silicon die"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover min-h-[280px] transition-transform duration-700 ease-out hover:scale-[1.02]"
              />
            </div>
          </div>
        </section>

        {/* Toolchain Flow */}
        <section id="toolchain" className="border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 scroll-reveal">
              <div className="max-w-2xl space-y-2">
                <h2 className="text-3xl font-bold tracking-tight text-foreground">
                  Open-source Gowin build pipeline
                </h2>
                <p className="text-sm text-muted-foreground">
                  Conceptual 6-stage flow simulated deterministically in-browser, with exportable
                  Python scripts for local execution using OSS CAD Suite and LiteX.
                </p>
              </div>
              <Button onClick={() => launchBuilder('build')}>
                Open Build Pipeline
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              {[
                { step: '01', name: 'LiteX Config', desc: 'soc.py & CSR map' },
                { step: '02', name: 'HDL Gen', desc: 'Verilog & BIOS init' },
                { step: '03', name: 'Yosys', desc: 'synth_gowin netlist' },
                { step: '04', name: 'nextpnr', desc: 'Place, route & CST' },
                { step: '05', name: 'Apicula', desc: 'GW1NR-9C .fs pack' },
                { step: '06', name: 'Flash', desc: 'openFPGALoader' },
              ].map((s, idx) => (
                <div
                  key={s.step}
                  className={`rounded-lg border border-border bg-card p-4 space-y-1.5 scroll-reveal transition-stagger-${idx + 1} transition-colors hover:border-foreground/30`}
                >
                  <div className="font-mono text-xs text-primary font-semibold">{s.step}</div>
                  <div className="text-sm font-semibold text-foreground">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 text-xs text-muted-foreground">
          <span>LiteX Visual SoC Builder · Reference Tang Nano 9K Environment</span>
          <span>Browser-only simulation · Verify pin constraints before flashing hardware</span>
        </div>
      </footer>
    </div>
  );
}
