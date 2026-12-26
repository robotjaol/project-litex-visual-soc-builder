import type { ResourceUsage, TangNanoPinRef } from './types';

/**
 * Reference device profile for the Sipeed Tang Nano 9K (Gowin GW1NR-LV9QN88PC6/I5, GW1NR-9C).
 * Resource counts reflect published Gowin GW1NR-9 datasheet figures.
 * Pin locations are labeled as reference defaults and should be confirmed against
 * the user's specific board revision schematic and LiteX-Boards tang_nano_9k platform file.
 */
export const TANG_NANO_9K_PROFILE = {
  id: 'tang_nano_9k' as const,
  boardName: 'Sipeed Tang Nano 9K',
  vendor: 'Sipeed',
  fpgaPart: 'GW1NR-LV9QN88PC6/I5',
  fpgaFamily: 'Gowin LittleBee (GW1NR-9C)',
  package: 'QFN88 (88-pin)',
  toolchain: 'Yosys + nextpnr-gowin + Apicula (Project Apicula)',
  programmer: 'openFPGALoader -b tangnano9k',
  litexPlatform: 'litex_boards.platforms.sipeed_tang_nano_9k',
  inputClockMhz: 27,
  embeddedPsramMb: 8,
  spiFlashMb: 4,
  userFlashKbit: 608,
  plls: 2,
  capacity: {
    lut: 8640,
    ff: 6480,
    bsram: 26,
    dsp: 20,
    io: 72,
  } satisfies ResourceUsage,
  capacityNotes: {
    lut: 'Gowin LUT4 logic units (reference datasheet value)',
    ff: 'Configurable flip-flops / registers (reference datasheet value)',
    bsram: '18 Kbit Block SRAM tiles (468 Kbit total; ~58.5 KB raw before overhead)',
    dsp: '18×18 MULTALU / DSP slices',
    io: 'Approximate package I/O count; usable board-routed pins are fewer',
  },
  supportedIoStandards: ['LVCMOS33', 'LVCMOS18', 'LVDS25'] as const,
  banks: [
    { bank: 1, voltage: '3.3V', notes: 'Primary clock input (27 MHz) and SPI flash interface (reference).' },
    { bank: 2, voltage: '3.3V', notes: 'On-board USB-UART bridge and expansion header signals (reference).' },
    { bank: 3, voltage: '1.8V / 3.3V', notes: 'On-board LEDs and push buttons; verify PCB revision bank voltage.' },
  ],
  dataSourceNotice:
    'Reference configuration derived from publicly documented Sipeed Tang Nano 9K / GW1NR-9C conventions. Confirm exact pin numbers, polarity, and bank voltages against your board schematic before hardware synthesis.',
};

export const TANG_NANO_9K_PIN_REFS: TangNanoPinRef[] = [
  { pin: '52', bank: 1, ioStandard: 'LVCMOS33', label: 'XTAL 27 MHz', category: 'clock', verification: 'reference', notes: 'On-board 27 MHz reference oscillator input (confirm on schematic).' },
  { pin: '17', bank: 2, ioStandard: 'LVCMOS33', label: 'UART TX (FPGA -> USB)', category: 'uart', verification: 'reference', notes: 'Connected to BL702 USB-UART bridge RX (verify TX/RX orientation).' },
  { pin: '18', bank: 2, ioStandard: 'LVCMOS33', label: 'UART RX (USB -> FPGA)', category: 'uart', verification: 'reference', notes: 'Connected to BL702 USB-UART bridge TX (verify TX/RX orientation).' },
  { pin: '4', bank: 3, ioStandard: 'LVCMOS18', label: 'Button S1 (active-low)', category: 'button', verification: 'reference', notes: 'User push-button S1; commonly used as active-low reset or IRQ input.' },
  { pin: '3', bank: 3, ioStandard: 'LVCMOS18', label: 'Button S2 (active-low)', category: 'button', verification: 'reference', notes: 'User push-button S2; verify bank voltage on your board revision.' },
  { pin: '10', bank: 3, ioStandard: 'LVCMOS18', label: 'LED 0 (active-low)', category: 'led', verification: 'reference', notes: 'On-board LED 0 (active-low sink).' },
  { pin: '11', bank: 3, ioStandard: 'LVCMOS18', label: 'LED 1 (active-low)', category: 'led', verification: 'reference', notes: 'On-board LED 1 (active-low sink).' },
  { pin: '13', bank: 3, ioStandard: 'LVCMOS18', label: 'LED 2 (active-low)', category: 'led', verification: 'reference', notes: 'On-board LED 2 (active-low sink).' },
  { pin: '14', bank: 3, ioStandard: 'LVCMOS18', label: 'LED 3 (active-low)', category: 'led', verification: 'reference', notes: 'On-board LED 3 (active-low sink).' },
  { pin: '15', bank: 3, ioStandard: 'LVCMOS18', label: 'LED 4 (active-low)', category: 'led', verification: 'reference', notes: 'On-board LED 4 (active-low sink).' },
  { pin: '16', bank: 3, ioStandard: 'LVCMOS18', label: 'LED 5 (active-low)', category: 'led', verification: 'reference', notes: 'On-board LED 5 (active-low sink).' },
  { pin: '59', bank: 1, ioStandard: 'LVCMOS33', label: 'SPI Flash CLK', category: 'flash', verification: 'reference', notes: 'External 32 Mbit SPI NOR flash clock.' },
  { pin: '60', bank: 1, ioStandard: 'LVCMOS33', label: 'SPI Flash CS_N', category: 'flash', verification: 'unverified', notes: 'Commonly pin 60 or 38 depending on documentation; confirm before synthesis.' },
  { pin: '61', bank: 1, ioStandard: 'LVCMOS33', label: 'SPI Flash MOSI', category: 'flash', verification: 'reference', notes: 'External SPI flash SI / MOSI.' },
  { pin: '62', bank: 1, ioStandard: 'LVCMOS33', label: 'SPI Flash MISO', category: 'flash', verification: 'reference', notes: 'External SPI flash SO / MISO.' },
  { pin: '25', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 25', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin; confirm pinout silkscreen.' },
  { pin: '26', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 26', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin; confirm pinout silkscreen.' },
  { pin: '27', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 27', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin; confirm pinout silkscreen.' },
  { pin: '28', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 28', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin; confirm pinout silkscreen.' },
  { pin: '29', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 29', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin; confirm pinout silkscreen.' },
  { pin: '30', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 30', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin; confirm pinout silkscreen.' },
  { pin: '31', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J6 Pin 31', category: 'header', header: 'J6', verification: 'unverified', notes: 'General-purpose breakout pin; commonly used for I2C/SPI experiments.' },
  { pin: '32', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J6 Pin 32', category: 'header', header: 'J6', verification: 'unverified', notes: 'General-purpose breakout pin; commonly used for I2C/SPI experiments.' },
  { pin: '33', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J6 Pin 33', category: 'header', header: 'J6', verification: 'unverified', notes: 'General-purpose breakout pin; verify against silkscreen.' },
  { pin: '34', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J6 Pin 34', category: 'header', header: 'J6', verification: 'unverified', notes: 'General-purpose breakout pin; verify against silkscreen.' },
  { pin: '35', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J6 Pin 35', category: 'header', header: 'J6', verification: 'unverified', notes: 'General-purpose breakout pin; verify against silkscreen.' },
  { pin: '36', bank: 1, ioStandard: 'LVCMOS33', label: 'SD Card CLK (TF)', category: 'sd', verification: 'unverified', notes: 'On-board MicroSD slot clock; verify before assigning.' },
  { pin: '37', bank: 1, ioStandard: 'LVCMOS33', label: 'SD Card MOSI (TF)', category: 'sd', verification: 'unverified', notes: 'On-board MicroSD slot CMD/MOSI.' },
  { pin: '38', bank: 1, ioStandard: 'LVCMOS33', label: 'SD Card CS_N (TF)', category: 'sd', verification: 'unverified', notes: 'On-board MicroSD slot DAT3/CS.' },
  { pin: '39', bank: 1, ioStandard: 'LVCMOS33', label: 'SD Card MISO (TF)', category: 'sd', verification: 'unverified', notes: 'On-board MicroSD slot DAT0/MISO.' },
  { pin: '48', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 48', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin (verify voltage bank).' },
  { pin: '49', bank: 2, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 49', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin.' },
  { pin: '51', bank: 1, ioStandard: 'LVCMOS33', label: 'Header J5 Pin 51', category: 'header', header: 'J5', verification: 'unverified', notes: 'General-purpose breakout pin near 27 MHz clock input.' },
];

export function findPinRef(pinNumber: string): TangNanoPinRef | undefined {
  return TANG_NANO_9K_PIN_REFS.find((p) => p.pin === pinNumber.trim());
}

export function computeRpllApprox(inputMhz: number, targetMhz: number): {
  idiv: number;
  fbdiv: number;
  actualMhz: number;
  errorPct: number;
  vcoMhz: number;
  odiv: number;
  withinSpec: boolean;
} {
  let best = { idiv: 0, fbdiv: 0, odiv: 16, actualMhz: inputMhz, errorPct: 100, vcoMhz: 432 };
  const odivOptions = [2, 4, 8, 16, 32, 48, 64, 80, 96, 112, 128];

  for (let idiv = 0; idiv < 16; idiv++) {
    for (let fbdiv = 0; fbdiv < 48; fbdiv++) {
      const fclk = (inputMhz * (fbdiv + 1)) / (idiv + 1);
      if (fclk < 3.125 || fclk > 600) continue;
      const err = Math.abs(fclk - targetMhz) / targetMhz;
      if (err < best.errorPct / 100 - 1e-6) {
        let chosenOdiv = 16;
        for (const od of odivOptions) {
          const vco = fclk * od;
          if (vco >= 400 && vco <= 1200) {
            chosenOdiv = od;
            break;
          }
        }
        best = {
          idiv,
          fbdiv,
          odiv: chosenOdiv,
          actualMhz: Number(fclk.toFixed(3)),
          errorPct: Number((err * 100).toFixed(3)),
          vcoMhz: Number((fclk * chosenOdiv).toFixed(1)),
        };
      }
    }
  }

  return {
    ...best,
    withinSpec: best.vcoMhz >= 400 && best.vcoMhz <= 1200 && best.actualMhz <= 84,
  };
}
