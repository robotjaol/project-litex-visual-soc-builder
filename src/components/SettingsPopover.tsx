import React, { useState } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { SlidersHorizontal } from 'lucide-react';
import { SettingsPanel } from './SettingsPanel';

export function SettingsPopover({
  onOpenProject,
  onOpenShortcuts,
}: {
  onOpenProject: () => void;
  onOpenShortcuts: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Workspace settings"
          title="Settings"
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[calc(100vw-1.5rem)] max-w-[368px] overflow-hidden rounded-xl border border-border bg-popover/98 text-popover-foreground shadow-xl backdrop-blur-md focus:outline-none"
        >
          <SettingsPanel
            variant="popover"
            onClose={() => setOpen(false)}
            onOpenFullSettings={onOpenProject}
            onOpenShortcuts={onOpenShortcuts}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
