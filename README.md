<p align="center">
  <img src="docs/assets/icon.png" alt="LiteX Visual SoC Builder App Icon" width="96" height="96" />
</p>

<h1 align="center">LiteX Visual SoC Builder</h1>

<p align="center">
  <strong>A browser-based visual System-on-Chip (SoC) architecture designer, validator, and LiteX configuration builder targeting the Sipeed Tang Nano 9K (Gowin GW1NR-9C) FPGA.</strong>
</p>

<p align="center">
  <a href="https://ais-pre-eq6uk55k3ixtyb5nydg5rj-876229189452.asia-east1.run.app"><img src="https://img.shields.io/badge/Live%20Demo-Open%20App-1d4ed8?style=flat-square" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/React-19-0f172a?style=flat-square&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 7" />
  <img src="https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/FPGA-Gowin%20GW1NR--9C-047857?style=flat-square" alt="Target FPGA" />
  <a href="#testing"><img src="https://img.shields.io/badge/Domain%20Tests-7%2F7%20Passing-16a34a?style=flat-square" alt="Tests" /></a>
</p>

<p align="center">
  Compose RISC-V systems with <strong>VexRiscv</strong> and <strong>PicoRV32</strong>, wire Wishbone B4 and AXI4-Lite interconnects, validate memory maps and QFN88 pin constraints deterministically, inspect live LiteX Python &amp; Verilog output, and step through a simulated open-source Gowin build pipeline — all client-side with zero backend dependencies.
</p>

<p align="center">
  <img src="docs/screenshots/soc-canvas.png" alt="LiteX Visual SoC Builder — Interactive SoC Canvas" width="100%" />
</p>

---

## Table of Contents

- [Key Features](#key-features)
- [Brand & Tab Icon Assets](#brand--tab-icon-assets)
- [Workspace Tour & Screenshots](#workspace-tour--screenshots)
  - [Landing & Hardware Showcase](#landing--hardware-showcase)
  - [Visual SoC Canvas (Light & Dark Shell)](#visual-soc-canvas-light--dark-shell)
  - [Auto-Expand Navigation & Unified Settings](#auto-expand-navigation--unified-settings)
  - [RISC-V Core Configurator](#risc-v-core-configurator)
  - [Memory Map & Register Inspector](#memory-map--register-inspector)
  - [Clock Domains & Reset Network](#clock-domains--reset-network)
  - [Tang Nano 9K Board & Pin Constraints](#tang-nano-9k-board--pin-constraints)
  - [FPGA Resource Estimation](#fpga-resource-estimation)
  - [Deterministic Code Generation & ZIP Export](#deterministic-code-generation--zip-export)
  - [Simulated FPGA Build Pipeline](#simulated-fpga-build-pipeline)
- [Target Hardware Reference](#target-hardware-reference)
- [Generated Project Package](#generated-project-package)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Getting Started](#getting-started)
- [Testing](#testing)
- [Project Architecture](#project-architecture)
- [Important Disclaimers](#important-disclaimers)

---

## Key Features

| Feature | What It Does |
| --- | --- |
| **Visual SoC Canvas** | Interactive node-based architecture editor built on `@xyflow/react` v13 with typed ports (Wishbone B4, AXI4-Lite, I-Bus, D-Bus, Clock, Reset, IRQ, JTAG, FPGA I/O), live protocol checks, animated signal flow, auto-layout, minimap, subsystem grouping, context menu, and contextual property inspection. |
| **High-Contrast Solid Plain Canvas** | Calm solid dark canvas (`#0f1217` / `#0b0e13`) paired with stripeless matte graphite block nodes and uniform neutral borders — eliminating distracting grid lines and colored side accents for effortless reading. |
| **Smooth Auto-Expand Navigation** | The left icon rail rests compactly and smoothly expands on cursor hover or keyboard focus without shifting the canvas. Click **Pin open** to dock labels permanently. |
| **Unified Settings System** | Searchable, Apple-inspired **Settings** experience (available as a header popover and full centered modal) with progressive disclosure, **Expand All / Collapse All**, sliders with numeric readouts, **Plain / Dots / Lines** canvas background control, live theme switching, staged **Save / Cancel / Restore previous** for hardware parameters, and inline confirmations for destructive resets. |
| **Deterministic Validation Engine** | Continuously catches missing CPUs, memory overlaps, alignment issues, BSRAM capacity overflows, duplicate IRQ assignments, clock-domain crossings (CDC), and duplicate/unmapped QFN88 pins. |
| **RISC-V Core Modeling** | Compare **VexRiscv** and **PicoRV32** footprints live against GW1NR-9C budgets with M/C extension toggles, I/D cache sizing, and JTAG debug configuration. |
| **Memory Map & Register Preview** | Visualize 32-bit address apertures, edit base addresses and sizes with live hex validation, verify natural alignment, and inspect CSR register layouts. |
| **Clock Domains & Reset Tree** | Model the 27 MHz oscillator through Gowin `rPLL` divider approximations (`IDIV`, `FBDIV`, `ODIV`, VCO range check) and `AsyncResetSynchronizer`, with automatic CDC warnings. |
| **Board & Pin Constraints** | Manage QFN88 constraints (`clk27`, `rst_n`, `serial_tx`, `serial_rx`, `leds_n[0..3]`, and custom signals) with I/O standards, pull resistors, conflict checks, and **Reference vs. User Confirmed** verification badges. |
| **Resource Estimation & Codegen** | Track live estimated LUT4, FF, BSRAM, DSP, and I/O pad usage and automatically generate 9 synchronized LiteX/Verilog/CST/C/JSON files downloadable individually or as a ZIP archive via `jszip`. |
| **Simulated Build Pipeline** | Step deterministically through **LiteX Config → HDL Gen → Yosys → nextpnr-gowin → Apicula → OpenFPGALoader** with readiness gating, logs, and clear simulation labeling. |
| **100% Client-Side Persistence** | Runs entirely in the browser with `localStorage` persistence, undo/redo history, copy/paste, presets, and JSON project import/export. No backend, accounts, or API keys required. |

---

## Brand & Tab Icon Assets

The application features a custom minimalist FPGA QFN-package emblem depicting an internal SoC interconnect topology — designed for high contrast and legibility from `16×16px` browser tabs up to high-DPI displays.

<p align="center">
  <img src="docs/assets/icon.png" alt="LiteX Visual SoC Builder Icon Preview" width="84" height="84" />
</p>

| Asset | Size / Format | Purpose |
| --- | --- | --- |
| `public/favicon.svg` | Vector SVG | Scalable browser tab icon (modern browsers) and header brand mark |
| `public/favicon-32x32.png` | `32×32` PNG | Fallback browser tab favicon |
| `public/apple-touch-icon.png` | `180×180` PNG | iOS / Safari Home Screen icon |
| `public/icon-512.png` | `512×512` PNG | High-resolution app icon asset |
| `docs/assets/icon.png` | `256×256` PNG | README & documentation emblem |

---

## Workspace Tour & Screenshots

### Landing & Hardware Showcase

Editorial engineering entry featuring the custom brand emblem, an interactive VexRiscv / PicoRV32 reference topology preview on a solid plain dark surface, live GW1NR-9C device summary, scroll-revealed hardware specs, and a 6-stage open Gowin toolchain overview.

<p align="center">
  <img src="docs/screenshots/landing-hero.png" alt="Landing Hero with Brand Icon and Solid Plain Reference Topology" width="100%" />
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/landing-hardware.png" alt="Sipeed Tang Nano 9K Target Hardware Profile" />
      <p align="center"><sub>Sipeed Tang Nano 9K (GW1NR-9C) reference specification</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/landing-toolchain.png" alt="Open-source Gowin Build Pipeline Overview" />
      <p align="center"><sub>RISC-V comparison &amp; 6-stage open Gowin toolchain flow</sub></p>
    </td>
  </tr>
</table>

---

### Visual SoC Canvas (Light & Dark Shell)

Compose processor cores, Wishbone B4 / AXI4-Lite interconnects, memories, peripherals, clocks, resets, and Tang Nano 9K pads on a solid plain dark surface engineered for strong figure-ground contrast. Nodes use matte graphite surfaces with uniform neutral borders (no single-side colored stripes), and both side drawers collapse smoothly to maximize canvas room.

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/soc-canvas.png" alt="SoC Canvas Light Shell with Plain Dark Canvas" />
      <p align="center"><sub>Light shell — solid plain dark canvas, high-contrast stripeless blocks</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/dark-mode.png" alt="SoC Canvas Dark Mode with Plain Dark Canvas" />
      <p align="center"><sub>Dark shell — cohesive low-glare schematic environment</sub></p>
    </td>
  </tr>
</table>

---

### Auto-Expand Navigation & Unified Settings

The left navigation rail rests compactly as icons and **smoothly expands on pointer hover or keyboard focus** without shifting the canvas, with a **Pin open** control when you want labels permanently docked. All workspace and hardware preferences live in one searchable **Settings** experience (available as both a header popover and full centered modal).

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/sidebar-hover.png" alt="Auto-Expanding Navigation Rail on Hover" />
      <p align="center"><sub>Hover-activated smooth navigation rail with Pin open option</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/settings-modal.png" alt="Unified Settings Modal with Progressive Disclosure" />
      <p align="center"><sub>Centered Settings modal — search, live theme &amp; Plain canvas default</sub></p>
    </td>
  </tr>
</table>

---

### RISC-V Core Configurator

Configure core variant, ISA extensions (`M`, `C`), hardware JTAG debug plugin, and I/D cache sizes while comparing core-only LUT4, Flip-Flop, BSRAM, and DSP estimates between **VexRiscv** and **PicoRV32**.

<p align="center">
  <img src="docs/screenshots/riscv-cores.png" alt="RISC-V Core Configuration and Comparison" width="100%" />
</p>

---

### Memory Map & Register Inspector

Visual 32-bit address aperture breakdown paired with an editable allocation table featuring live hex validation, natural alignment checks, overlap detection, internal BSRAM budgeting, and CSR register previews.

<p align="center">
  <img src="docs/screenshots/memory-map.png" alt="Memory Map and Register Inspector" width="100%" />
</p>

---

### Clock Domains & Reset Network

Inspect the clock distribution tree on a solid plain dark background from the 27 MHz on-board crystal oscillator through Gowin `rPLL` divider approximations (`IDIV`, `FBDIV`, `ODIV`, VCO range check) and `AsyncResetSynchronizer`, plus live CDC validation.

<p align="center">
  <img src="docs/screenshots/clocks-resets.png" alt="Clock Domains and Reset Network" width="100%" />
</p>

---

### Tang Nano 9K Board & Pin Constraints

Manage external FPGA signal constraints (`clk27`, `rst_n`, `serial_tx`, `serial_rx`, `leds_n[0..3]`, and custom signals) with QFN88 pin conflict checks, direction, I/O standard (`LVCMOS33` / `LVCMOS18`), pull resistors, and explicit **Reference vs. User Confirmed** verification badges.

<p align="center">
  <img src="docs/screenshots/board-pins.png" alt="Tang Nano 9K Board Profile and Pin Constraints" width="100%" />
</p>

---

### FPGA Resource Estimation

Track estimated **LUT4**, **Flip-Flop (DFF)**, **Block SRAM (18 Kb)**, **DSP (18×18 MULTALU)**, and **Package I/O Pad** utilization against GW1NR-LV9QN88PC6/I5 limits, including per-module manual LUT overrides.

<p align="center">
  <img src="docs/screenshots/resources.png" alt="FPGA Resource Estimation Dashboard" width="100%" />
</p>

---

### Deterministic Code Generation & ZIP Export

Every canvas or inspector edit immediately regenerates synchronized LiteX Python, Gowin physical constraints, Verilog top-level wrappers, C/JSON memory maps, and build scripts — ready to copy, download individually, or export as a complete `.zip` archive.

<p align="center">
  <img src="docs/screenshots/code-output.png" alt="Generated Source Package Viewer and ZIP Export" width="100%" />
</p>

---

### Simulated FPGA Build Pipeline

Step through a conceptual 6-stage open-source Gowin toolchain (**LiteX Config → HDL Generation → Yosys → nextpnr-gowin → Apicula → OpenFPGALoader**) with readiness gating, per-stage log output, and artifact previews.

<p align="center">
  <img src="docs/screenshots/build-pipeline.png" alt="Simulated FPGA Build Pipeline" width="100%" />
</p>

---

## Target Hardware Reference

| Specification | Reference Value |
| --- | --- |
| **Board** | Sipeed Tang Nano 9K |
| **FPGA Part** | Gowin `GW1NR-LV9QN88PC6/I5` (`GW1NR-9C`) |
| **Package** | QFN88 (88-pin) |
| **Logic Capacity** | 8,640 LUT4 · 6,480 Flip-Flops |
| **Block SRAM** | 26 × 18 Kbit (~468 Kbit total) |
| **DSP Blocks** | 20 × 18×18 MULTALU |
| **On-Board Clock** | 27 MHz crystal oscillator · 2 rPLLs |
| **Off-Chip / Embedded Memory** | 8 MB embedded PSRAM · 4 MB SPI Flash |

---

## Generated Project Package

Exporting from **Code Output** (or the header **Export** button) produces:

| File | Description |
| --- | --- |
| `soc.py` | LiteX Python SoC definition (`_CRG`, CPU core, memory map, CSR peripherals) |
| `platform_tangnano9k.py` | Reference Tang Nano 9K LiteX platform definition |
| `tangnano9k.cst` | Gowin physical pin & I/O standard constraint file |
| `top.v` | Top-level Verilog integration wrapper |
| `memory_map.json` | Machine-readable memory region and peripheral map |
| `memory_map.h` | C firmware header with base addresses and sizes |
| `build.py` | Reference local OSS CAD Suite build script |
| `README.md` | Project overview and local build checklist |
| `project.litex-soc.json` | Re-importable visual builder project snapshot |

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + K` | Open Command Palette |
| `Cmd/Ctrl + Z` | Undo last canvas/config edit |
| `Cmd/Ctrl + Shift + Z` / `Ctrl + Y` | Redo |
| `?` | Open Keyboard Shortcuts modal |
| `Delete` / `Backspace` | Remove selected canvas block(s) |
| `Cmd/Ctrl + C` / `Cmd/Ctrl + V` | Copy / Paste selected block |
| `Escape` / `Enter` / `Space` | Skip boot screen immediately |

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (20+ recommended)
- **npm** (or Bun)

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev
```

Append `?autostart=1` to the URL (e.g., `http://localhost:3000/?autostart=1`) to skip the intro boot screen and open straight into the SoC builder.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite dev server on port `3000` (`0.0.0.0`) |
| `npm run build` | Builds the production bundle to `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes build output (`dist`) |

---

## Testing

Core domain logic (presets, memory overlap detection, pin conflicts, RISC-V extension deltas, dynamic codegen, and build readiness gating) is covered by deterministic unit tests using `tsx` and `node:test`:

```bash
npx --yes tsx --test src/domain/engine.test.ts
```

Current status: **7/7 passing** (default VexRiscv preset readiness, PicoRV32 compact area comparison, memory overlap detection, QFN88 pin conflict detection, dynamic codegen mutation sync, M/C extension resource delta, and missing-CPU build pipeline blocking).

---

## Project Architecture

```text
.
├── public/
│   ├── favicon.svg             # Scalable SVG tab icon & header brand mark
│   ├── favicon-32x32.png       # Standard PNG browser favicon
│   ├── apple-touch-icon.png    # iOS Home Screen icon (180x180)
│   └── icon-512.png            # High-res app icon (512x512)
├── docs/
│   ├── assets/                 # README emblem (icon.png, icon.svg)
│   └── screenshots/            # Verified UI captures embedded in this README
├── index.html                  # Entry HTML, favicons, theme-color & Google Fonts
├── package.json                # Scripts & dependencies
├── vite.config.ts              # Vite + Tailwind v4 + static asset copy plugin
└── src/
    ├── App.tsx                 # Shell, boot screen, skeleton transitions, modals & drawers
    ├── index.css               # Plain dark canvas tokens, motion keyframes & reduced-motion guards
    ├── assets/images/          # Studio FPGA macro & silicon die reference photography
    ├── domain/                 # Pure, UI-independent FPGA engineering engine
    │   ├── types.ts            # Typed SoC graph, ports, constraints & project models
    │   ├── tangNano9k.ts       # GW1NR-9C reference profile & rPLL approximation math
    │   ├── catalog.ts          # Block catalog, protocols, CSR register maps & factories
    │   ├── presets.ts          # VexRiscv Base SoC & PicoRV32 Compact presets
    │   ├── validation.ts       # Memory, IRQ, clock/CDC & pin constraint validators
    │   ├── resources.ts        # Heuristic LUT/FF/BSRAM/DSP estimation & comparison
    │   ├── codegen.ts          # Deterministic multi-file LiteX/Verilog/CST generator
    │   ├── buildPipeline.ts    # Deterministic 6-stage simulated build runner
    │   └── engine.test.ts      # Unit tests (node:test via tsx)
    ├── store/
    │   └── socStore.tsx        # React Context + reducer, undo/redo & localStorage persistence
    ├── hooks/
    │   └── useScrollReveal.ts  # IntersectionObserver hook for scroll-revealed sections
    └── components/
        ├── LandingPage.tsx     # Editorial overview, brand mark & plain dark topology preview
        ├── BootScreen.tsx      # Minimalist monochrome boot curtain
        ├── WorkspaceSkeleton.tsx # Hairline skeleton loader for view transitions
        ├── TopToolbar.tsx      # Header bar with brand icon, undo/redo, ⌘K, Settings & export
        ├── SidebarRail.tsx     # Smooth hover/focus auto-expanding icon rail with Pin toggle
        ├── SidebarExplorer.tsx # Searchable component library & hierarchy explorer
        ├── SocCanvas.tsx       # @xyflow/react interactive SoC block diagram (plain dark canvas)
        ├── HardwareNode.tsx    # Stripeless matte graphite block node with typed handles
        ├── SignalEdge.tsx      # Protocol-styled animated signal edge
        ├── PropertyInspector.tsx # Contextual block/edge inspector & live utilization
        ├── SettingsPanel.tsx   # Unified searchable Settings panel with progressive disclosure
        ├── SettingsPopover.tsx # Header popover wrapper for SettingsPanel
        ├── RiscvWorkspace.tsx  # VexRiscv vs PicoRV32 configurator
        ├── MemoryMapWorkspace.tsx # 32-bit address aperture visualizer & allocation table
        ├── ClockResetWorkspace.tsx # CRG/rPLL calculator & CDC checker (plain dark tree diagram)
        ├── BoardPinsWorkspace.tsx # Tang Nano 9K QFN88 pin constraints & reference directory
        ├── ResourcesWorkspace.tsx # Utilization dashboard & manual override table
        ├── CodeWorkspace.tsx   # Syntax-highlighted code viewer & JSZip export
        ├── BuildPipelineWorkspace.tsx # Simulated 6-stage toolchain interface
        ├── DocsWorkspace.tsx   # Embedded LiteX & Tang Nano 9K reference guide
        ├── CommandPalette.tsx  # ⌘K quick navigation & action launcher
        ├── ShortcutsModal.tsx  # Keyboard shortcut reference
        ├── ProjectModal.tsx    # Full-window centered Settings modal wrapper
        └── ui/                 # Accessible primitives (button, input, slider, dialog, etc.)
```

### Core Tech Stack

- **UI & State**: React 19, TypeScript 7, Tailwind CSS v4, Radix UI primitives, Lucide icons
- **Graph Engine**: `@xyflow/react` v13.1 (using `NodeChangeset` API)
- **Packaging**: `jszip` for client-side ZIP archive generation
- **Build & Tooling**: Vite 8, `tsx` + `node:test`

---

## Important Disclaimers

1. **Reference Pin Data**: All Tang Nano 9K pin mappings, polarities, and bank voltage defaults included in this tool are explicitly labeled as **reference configuration data**. Always verify exact pin numbers and `IO_TYPE` standards against your Sipeed Tang Nano 9K schematic revision before synthesizing or flashing real hardware.
2. **Simulated Build Pipeline**: The in-browser 6-stage build pipeline does **not** execute Yosys, `nextpnr-gowin`, Project Apicula, LiteX, or `openFPGALoader` binaries. Logs, timing margins, and resource snapshots are deterministic client-side simulations. Export the ZIP package from **Code Output** to run the real toolchain locally (e.g., via OSS CAD Suite and LiteX).
3. **Estimated Resource Counts**: LUT4, flip-flop, BSRAM, and DSP numbers represent architectural estimation heuristics and user-provided overrides — actual utilization will vary after synthesis and place-and-route.

---

<p align="center">
  <img src="docs/assets/icon.png" alt="" width="20" height="20" align="absmiddle" />
  &nbsp;<sub>Built for visual hardware exploration with LiteX, RISC-V, and the Sipeed Tang Nano 9K ecosystem.</sub>
</p>
