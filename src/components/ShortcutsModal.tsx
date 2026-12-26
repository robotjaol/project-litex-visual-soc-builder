import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/primitives';

const SHORTCUTS = [
  ['Ctrl / ⌘ + K', 'Open command palette'],
  ['Ctrl / ⌘ + Z', 'Undo last architecture edit'],
  ['Ctrl / ⌘ + Y', 'Redo architecture edit'],
  ['Ctrl / ⌘ + C', 'Copy selected hardware block'],
  ['Ctrl / ⌘ + V', 'Paste copied block onto canvas'],
  ['Delete / Backspace', 'Delete selected block(s) or edge'],
  ['Right-click block', 'Open contextual duplicate/delete menu'],
  ['Scroll wheel', 'Zoom canvas in/out'],
  ['?', 'Open keyboard shortcut reference'],
];

export function ShortcutsModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Shortcuts are active inside the builder whenever no text input is focused.
          </DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-border rounded-md border border-border text-xs">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} className="flex items-center justify-between gap-4 px-3 py-2">
              <span className="text-foreground">{desc}</span>
              <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground whitespace-nowrap">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
