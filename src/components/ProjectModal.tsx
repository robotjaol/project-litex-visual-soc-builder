import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/primitives';
import { SettingsPanel } from './SettingsPanel';

export function ProjectModal({
  open,
  onOpenChange,
  onOpenShortcuts,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenShortcuts?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-6 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Project and Workspace Settings</DialogTitle>
          <DialogDescription>
            Configure appearance, interface layout, canvas rendering, hardware parameters, and project data.
          </DialogDescription>
        </DialogHeader>
        <SettingsPanel
          variant="modal"
          onClose={() => onOpenChange(false)}
          onOpenShortcuts={() => {
            onOpenChange(false);
            onOpenShortcuts?.();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
