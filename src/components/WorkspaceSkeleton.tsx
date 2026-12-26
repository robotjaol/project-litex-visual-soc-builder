import React from 'react';
import type { WorkspaceView } from '@/src/domain/types';

export function WorkspaceSkeleton({ view }: { view: WorkspaceView }) {
  if (view === 'code') {
    return (
      <div
        aria-label="Loading code view"
        className="flex flex-1 min-h-0 overflow-hidden bg-background"
      >
        <div className="w-60 shrink-0 border-r border-border bg-card p-3 space-y-3">
          <div className="skeleton-block h-4 w-32 rounded" />
          <div className="space-y-2 pt-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-block h-8 w-full rounded-md" />
            ))}
          </div>
        </div>
        <div className="flex-1 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="skeleton-block h-4 w-40 rounded" />
            <div className="flex gap-2">
              <div className="skeleton-block h-7 w-16 rounded" />
              <div className="skeleton-block h-7 w-24 rounded" />
            </div>
          </div>
          <div className="space-y-2 pt-2">
            {['w-2/3', 'w-1/2', 'w-4/5', 'w-1/3', 'w-3/4', 'w-2/5', 'w-5/6', 'w-3/5', 'w-1/2', 'w-2/3', 'w-1/4', 'w-3/4'].map(
              (w, i) => (
                <div key={i} className={`skeleton-block h-3.5 rounded ${w}`} />
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label="Loading workspace"
      className="flex-1 overflow-hidden bg-background p-6"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header skeleton */}
        <div className="flex items-end justify-between border-b border-border pb-4 gap-4">
          <div className="space-y-2">
            <div className="skeleton-block h-6 w-64 rounded" />
            <div className="skeleton-block h-3.5 w-96 max-w-full rounded" />
          </div>
          <div className="skeleton-block h-8 w-32 rounded-md shrink-0" />
        </div>

        {/* Metrics / Stage row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border bg-card p-4 space-y-3">
              <div className="skeleton-block h-3 w-24 rounded" />
              <div className="skeleton-block h-7 w-20 rounded" />
              <div className="skeleton-block h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>

        {/* Main surface skeleton */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <div className="skeleton-block h-4 w-48 rounded" />
          <div className="space-y-2 pt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-block h-9 w-full rounded-md" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
