import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatHex(value: number, digits = 8): string {
  const safe = Math.max(0, value >>> 0);
  return '0x' + safe.toString(16).toUpperCase().padStart(digits, '0');
}

export function parseHexOrDec(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^0x[0-9a-fA-F_]+$/i.test(trimmed)) {
    const val = Number.parseInt(trimmed.replace(/_/g, ''), 16);
    return Number.isFinite(val) ? val : null;
  }
  if (/^[0-9_]+$/.test(trimmed)) {
    const val = Number.parseInt(trimmed.replace(/_/g, ''), 10);
    return Number.isFinite(val) ? val : null;
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    const kb = bytes / 1024;
    return `${Number.isInteger(kb) ? kb : kb.toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

export function sanitizeIdentifier(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return 'module';
  return /^[0-9]/.test(cleaned) ? `u_${cleaned}` : cleaned;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
